import { redirect } from "next/navigation";

export default function ConnectAccounts() {
  redirect("/account#connections");
}
