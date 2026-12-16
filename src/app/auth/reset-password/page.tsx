import Link from "next/link";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export default function ResetPasswordPage() {
  return (
    <AuthFormCard
      title="Reset your password"
      subtitle="We will send a secure recovery link via Supabase Auth"
      footer={
        <>
          Remembered your password?{" "}
          <Link
            href="/auth/login"
            className="font-semibold text-teal-700 hover:text-teal-800"
          >
            Back to sign in
          </Link>
        </>
      }
    >
      <ResetPasswordForm />
    </AuthFormCard>
  );
}
