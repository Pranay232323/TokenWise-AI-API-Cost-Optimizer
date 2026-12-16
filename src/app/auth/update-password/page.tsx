import Link from "next/link";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import { UpdatePasswordForm } from "@/components/auth/UpdatePasswordForm";

export default function UpdatePasswordPage() {
  return (
    <AuthFormCard
      title="Choose a new password"
      subtitle="Complete your TokenWise password recovery"
      footer={
        <>
          Return to{" "}
          <Link
            href="/auth/login"
            className="font-semibold text-teal-700 hover:text-teal-800"
          >
            Sign in
          </Link>
        </>
      }
    >
      <UpdatePasswordForm />
    </AuthFormCard>
  );
}
