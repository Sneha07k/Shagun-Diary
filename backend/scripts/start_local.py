"""Plan B: run the whole app on this laptop with AWS's open-source tools.

    DynamoDB Local (Docker)  <-  SAM CLI `sam local start-api` (same template.yaml)  <-  Vite frontend

Usage (from the repo root; the wrappers pick the backend venv's Python):
    .\\start-local.ps1                 Windows
    ./start-local.sh                  macOS / Linux
    ... --user asha                   act as another user (two browsers = two family members)
    ... --api-only                    skip the frontend
    ... --offline                     no Ollama: simple offline stand-ins instead of the model
    ... --stop                        stop the database container (data is kept)
    ... --reset                       delete all local data

Needs: Docker running, SAM CLI, Node/npm, and the backend venv (pip install -r requirements-dev.txt).
Extraction and the /ask agent use Ollama (llama3.2:3b) on this laptop; --offline uses simple
stand-ins instead. Photo reading stays a stand-in (FAKE_PHOTO): photos are dropped in Plan B.
Owner: Samidha.
"""

import argparse
import json
import os
import platform
import shutil
import signal
import socket
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
FRONTEND = BACKEND.parent / "frontend"
BUILD_DIR = BACKEND / ".aws-sam" / "local-build"
CACHE_DIR = BACKEND / ".aws-sam" / "local-cache"
ENV_FILE = BACKEND / ".aws-sam" / "local-env.json"

NETWORK = "shagun-local"
DB_CONTAINER = "shagun-dynamodb"
DB_VOLUME = "shagun-dynamodb-data"
DB_IMAGE = "amazon/dynamodb-local:3.3.2"
DB_HOST_PORT = 8100   # 8000 is often taken by other projects
API_PORT = 3000
TABLE = "shagun-local"
REGION = "ap-southeast-2"
OLLAMA_URL = "http://localhost:11434"
OLLAMA_MODEL = "llama3.2:3b"  # chosen by Sneha's eval
WIN = os.name == "nt"


def say(msg: str) -> None:
    print(f"[start-local] {msg}", flush=True)


def fail(msg: str) -> None:
    print(f"[start-local] ERROR: {msg}", file=sys.stderr, flush=True)
    sys.exit(1)


def run(cmd: list[str], check: bool = True, quiet: bool = False, **kw) -> subprocess.CompletedProcess:
    exe = shutil.which(cmd[0]) or cmd[0]  # Windows: finds sam.cmd / npm.cmd
    return subprocess.run([exe, *cmd[1:]], check=check, text=True,
                          capture_output=quiet, **kw)


def docker_ok(*args: str) -> bool:
    return run(["docker", *args], check=False, quiet=True).returncode == 0


# ---------------------------------------------------------------- checks

def preflight(need_frontend: bool) -> None:
    for tool in ["docker", "sam"] + (["npm"] if need_frontend else []):
        if not shutil.which(tool):
            fail(f"'{tool}' not found. See the Plan B setup in docs/TEAM_PLAN.md.")
    if not docker_ok("info"):
        fail("Docker is not running. Start Docker Desktop (or Finch) and try again.")
    try:
        import boto3  # noqa: F401
    except ImportError:
        fail("boto3 missing. Run with the backend venv: cd backend; pip install -r requirements-dev.txt")


def check_ollama() -> None:
    try:
        with urllib.request.urlopen(f"{OLLAMA_URL}/api/tags", timeout=5) as r:
            models = [m["name"] for m in json.load(r).get("models", [])]
    except OSError:
        fail("Ollama isn't running. Start the Ollama app (or `ollama serve`), or use --offline.")
    if OLLAMA_MODEL not in models:
        fail(f"Model {OLLAMA_MODEL} not downloaded. Run: ollama pull {OLLAMA_MODEL}   (or use --offline)")
    say(f"Ollama ready with {OLLAMA_MODEL}")


def lambda_arch() -> str:
    # Match the laptop's CPU so Lambda containers run without emulation.
    return "arm64" if platform.machine().lower() in ("arm64", "aarch64") else "x86_64"


def lan_ip() -> str:
    """This laptop's Wi-Fi address, so a phone on the same network can reach the API."""
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("10.255.255.255", 1))  # no packet is sent
            return s.getsockname()[0]
        except OSError:
            return "127.0.0.1"


# ---------------------------------------------------------------- database

def start_database() -> None:
    if not docker_ok("network", "inspect", NETWORK):
        run(["docker", "network", "create", NETWORK], quiet=True)
    if docker_ok("container", "inspect", DB_CONTAINER):
        running = run(["docker", "inspect", "-f", "{{.State.Running}}", DB_CONTAINER], quiet=True).stdout.strip()
        if running != "true":
            run(["docker", "start", DB_CONTAINER], quiet=True)
    else:
        say(f"starting DynamoDB Local ({DB_IMAGE}); data is kept in Docker volume '{DB_VOLUME}'")
        run(["docker", "run", "-d", "--name", DB_CONTAINER, "--network", NETWORK,
             "-p", f"{DB_HOST_PORT}:8000", "-v", f"{DB_VOLUME}:/home/dynamodblocal/data",
             "--user", "root",  # the image's default user can't write to a fresh volume
             DB_IMAGE, "-jar", "DynamoDBLocal.jar", "-sharedDb", "-dbPath", "./data"], quiet=True)
    create_table()


def create_table() -> None:
    import boto3
    from botocore.exceptions import BotoCoreError, ClientError

    client = boto3.client("dynamodb", endpoint_url=f"http://localhost:{DB_HOST_PORT}", region_name=REGION,
                          aws_access_key_id="local", aws_secret_access_key="local")
    for _ in range(30):
        try:
            client.list_tables()
            break
        except (BotoCoreError, ClientError):  # still starting
            time.sleep(1)
    else:
        fail(f"DynamoDB Local didn't start. See: docker logs {DB_CONTAINER}")
    try:
        client.create_table(  # same keys as DataTable in template.yaml
            TableName=TABLE, BillingMode="PAY_PER_REQUEST",
            AttributeDefinitions=[{"AttributeName": "PK", "AttributeType": "S"},
                                  {"AttributeName": "SK", "AttributeType": "S"}],
            KeySchema=[{"AttributeName": "PK", "KeyType": "HASH"},
                       {"AttributeName": "SK", "KeyType": "RANGE"}])
        say(f"created table '{TABLE}'")
    except client.exceptions.ResourceInUseException:
        pass
    say(f"DynamoDB Local ready on http://localhost:{DB_HOST_PORT}")


def stop_database(reset: bool) -> None:
    run(["docker", "rm", "-f", DB_CONTAINER], check=False, quiet=True)
    if reset:
        run(["docker", "volume", "rm", DB_VOLUME], check=False, quiet=True)
        say("local data deleted")
    else:
        say(f"database stopped; data kept in volume '{DB_VOLUME}'")


# ---------------------------------------------------------------- API

def overrides(arch: str) -> list[str]:
    return ["--parameter-overrides", f"Architecture={arch}", "BedrockModelId=local",
            "FunctionTimeout=60", "ModelTimeout=120"]


def build(arch: str) -> None:
    cmd = ["sam", "build", "--cached", "--build-dir", str(BUILD_DIR), "--cache-dir", str(CACHE_DIR), *overrides(arch)]
    if WIN:
        # Build in a Linux container: on Windows pip adds Windows-only packages
        # (mcp -> pywin32) that have no Linux version for the Lambda.
        cmd.append("--use-container")
    say(f"sam build ({arch}{', in a container' if WIN else ''}); the first build takes a few minutes")
    if run(cmd, check=False, cwd=BACKEND).returncode != 0:
        fail("sam build failed; see the output above.")


def write_env(offline: bool) -> None:
    # Applied to every function; sam local only overrides variables declared in template.yaml.
    ENV_FILE.write_text(json.dumps({"Parameters": {
        "TABLE_NAME": TABLE,
        "DYNAMODB_ENDPOINT": f"http://{DB_CONTAINER}:8000",
        "AUTH_MODE": "dev",
        "FAKE_EXTRACTION": "1" if offline else "",
        "FAKE_AGENT": "1" if offline else "",
        "FAKE_PHOTO": "1",   # photos are dropped in Plan B
        "MODEL_PROVIDER": "ollama",
        # Lambdas run in containers, so the laptop's Ollama isn't at localhost there.
        "OLLAMA_HOST": "http://host.docker.internal:11434",
        "OLLAMA_MODEL": OLLAMA_MODEL,
    }}, indent=2))


def start_api(arch: str) -> subprocess.Popen:
    env = {k: v for k, v in os.environ.items() if k not in ("AWS_PROFILE", "AWS_SESSION_TOKEN")}
    # Dummy credentials: boto3 inside the Lambda containers needs some, DynamoDB Local ignores them.
    env.update(AWS_ACCESS_KEY_ID="local", AWS_SECRET_ACCESS_KEY="local",
               AWS_DEFAULT_REGION=REGION, AWS_REGION=REGION, SAM_CLI_TELEMETRY="0")
    cmd = ["sam", "local", "start-api", "--template", str(BUILD_DIR / "template.yaml"),
           "--host", "0.0.0.0", "--port", str(API_PORT), "--region", REGION,
           "--docker-network", NETWORK, "--env-vars", str(ENV_FILE),
           "--warm-containers", "LAZY", *overrides(arch)]
    if platform.system() == "Linux":  # Docker Desktop (Windows/macOS) provides host.docker.internal itself
        cmd += ["--add-host", "host.docker.internal:host-gateway"]
    say("starting the API with sam local (each function's first call starts a container, ~5-10 s)")
    return spawn(cmd, BACKEND, env)


def wait_for_api(proc: subprocess.Popen) -> None:
    url = f"http://localhost:{API_PORT}/health"
    for _ in range(180):
        if proc.poll() is not None:
            fail("sam local exited; see its output above.")
        try:
            with urllib.request.urlopen(url, timeout=30) as r:
                if r.status == 200:
                    say(f"API ready on http://localhost:{API_PORT}")
                    return
        except OSError:
            time.sleep(2)
    fail("API didn't answer /health in time.")


# ---------------------------------------------------------------- frontend

def start_frontend(api_url: str, user: str) -> subprocess.Popen:
    if not (FRONTEND / "node_modules").exists():
        say("installing frontend packages (npm ci)")
        run(["npm", "ci", "--no-audit", "--no-fund"], cwd=FRONTEND)
    env = dict(os.environ)
    # Vite gives these priority over frontend/.env.local.
    env.update(VITE_API_URL=api_url, VITE_DEV_USER_ID=user)
    return spawn(["npm", "run", "dev", "--", "--host"], FRONTEND, env)


# ---------------------------------------------------------------- processes

def spawn(cmd: list[str], cwd: Path, env: dict) -> subprocess.Popen:
    exe = shutil.which(cmd[0]) or cmd[0]
    flags = subprocess.CREATE_NEW_PROCESS_GROUP if WIN else 0
    return subprocess.Popen([exe, *cmd[1:]], cwd=cwd, env=env, creationflags=flags,
                            start_new_session=not WIN)


def stop(procs: list[subprocess.Popen]) -> None:
    for p in procs:
        if p.poll() is None:
            if WIN:  # kill the whole tree (sam.cmd -> python, npm.cmd -> node)
                subprocess.run(["taskkill", "/T", "/F", "/PID", str(p.pid)], capture_output=True)
            else:
                os.killpg(p.pid, signal.SIGTERM)
    remove_lambda_containers()


def remove_lambda_containers() -> None:
    """sam local leaves its Lambda containers behind when it is killed; they're on our network."""
    ids = run(["docker", "ps", "-aq", "--filter", f"network={NETWORK}"], check=False, quiet=True).stdout.split()
    db = run(["docker", "ps", "-aq", "--filter", f"name=^{DB_CONTAINER}$"], check=False, quiet=True).stdout.split()
    leftovers = [i for i in ids if i not in db]
    if leftovers:
        run(["docker", "rm", "-f", *leftovers], check=False, quiet=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Run Shagun Diary locally (Plan B).")
    parser.add_argument("--user", default="demo-user", help="dev user id the frontend sends (X-User-Id)")
    parser.add_argument("--api-only", action="store_true", help="don't start the frontend")
    parser.add_argument("--offline", action="store_true", help="no Ollama: offline stand-ins for extraction and /ask")
    parser.add_argument("--stop", action="store_true", help="stop the database container, keep data")
    parser.add_argument("--reset", action="store_true", help="stop the database and delete local data")
    args = parser.parse_args()

    if args.stop or args.reset:
        stop_database(args.reset)
        return

    preflight(need_frontend=not args.api_only)
    if not args.offline:
        check_ollama()
    arch = lambda_arch()
    start_database()
    build(arch)
    write_env(args.offline)

    remove_lambda_containers()  # from an earlier run that was killed
    procs = [start_api(arch)]
    try:
        wait_for_api(procs[0])
        ip = lan_ip()
        if not args.api_only:
            procs.append(start_frontend(f"http://{ip}:{API_PORT}", args.user))
        say("-" * 60)
        say(f"API:      http://localhost:{API_PORT}   (phone: http://{ip}:{API_PORT})")
        say("App:      the 'Local:' / 'Network:' URLs Vite prints below")
        say(f"User:     {args.user}   (to act as another family member, restart with --user <name>)")
        say(f"Model:    {'offline stand-in (--offline)' if args.offline else OLLAMA_MODEL + ' via Ollama (~15 s per envelope)'}")
        say("Ctrl+C stops everything; data stays.")
        say("-" * 60)
        while all(p.poll() is None for p in procs):
            time.sleep(1)
        fail("a process exited; see its output above.")
    except KeyboardInterrupt:
        say("stopping...")
    finally:
        stop(procs)


if __name__ == "__main__":
    main()
