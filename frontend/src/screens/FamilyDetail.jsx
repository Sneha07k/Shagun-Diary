import { useParams } from "react-router-dom";

export default function FamilyDetail() {
  const { id } = useParams();
  return <h2>Family {id}</h2>;
}