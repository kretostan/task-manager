import { cookies } from "next/headers";
import Verification from "@/components/Auth/Verification";
import { registrationNoticeEmail } from "@/lib/registration-notice";

export default async function VerificationPage() {
  const cookieStore = await cookies();
  const email = await registrationNoticeEmail(
    cookieStore.get("registration-notice")?.value,
  );

  return <Verification initialEmail={email ?? ""} />;
}
