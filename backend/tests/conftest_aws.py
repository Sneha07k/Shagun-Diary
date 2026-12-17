"""Fake AWS (moto) fixtures for storage and handler tests.

Imported explicitly by test_storage.py / test_handlers_*.py so this file
stays Samidha's and doesn't touch other people's tests.
"""

import json

import boto3
import pytest
from moto import mock_aws

from handlers import http
from storage import Store

REGION = "ap-southeast-2"


@pytest.fixture
def aws_env(monkeypatch):
    for key, value in {"AWS_ACCESS_KEY_ID": "testing", "AWS_SECRET_ACCESS_KEY": "testing",
                       "AWS_SESSION_TOKEN": "testing", "AWS_DEFAULT_REGION": REGION,
                       "AWS_REGION": REGION, "FAKE_EXTRACTION": "1", "AUTH_MODE": "dev"}.items():
        monkeypatch.setenv(key, value)
    with mock_aws():
        yield


@pytest.fixture
def store(aws_env):
    table = boto3.resource("dynamodb", region_name=REGION).create_table(
        TableName="shagun-test",
        BillingMode="PAY_PER_REQUEST",
        AttributeDefinitions=[{"AttributeName": "PK", "AttributeType": "S"},
                              {"AttributeName": "SK", "AttributeType": "S"}],
        KeySchema=[{"AttributeName": "PK", "KeyType": "HASH"}, {"AttributeName": "SK", "KeyType": "RANGE"}],
    )
    s = Store(table)
    http.set_store(s)
    yield s
    http.set_store(None)


def call(handler, user="user-a", body=None, path=None, sub=True):
    """Invoke a handler the way API Gateway would, signed in as `user`."""
    event = {"body": json.dumps(body) if body is not None else None, "pathParameters": path or {},
             "requestContext": {"authorizer": {"jwt": {"claims": {"sub": user, "email": f"{user}@x.in"}}}}
             if sub else {}}
    response = handler(event, None)
    return response["statusCode"], json.loads(response["body"])
