import Link from "next/link";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import { SignupForm } from "@/components/auth/SignupForm";

export default function SignupPage() {
  return (
    <AuthFormCard
      title="Create your TokenWise account"
      subtitle="Persist LLM workloads across devices and generate share links"
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/auth/login"
            className="font-semibold text-teal-700 hover:text-teal-800"
          >
            Sign in
          </Link>
        </>
      }
    >
      <SignupForm />
    </AuthFormCard>
  );
}
