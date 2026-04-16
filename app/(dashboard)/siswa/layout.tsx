import { ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  getStudentSessionByCookie,
  STUDENT_SESSION_COOKIE,
} from "@/lib/modules/auth/student-auth-repository";

export default async function SiswaDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get(STUDENT_SESSION_COOKIE)?.value;

  const result = await getStudentSessionByCookie(cookieValue);

  if (!result.ok) {
    redirect("/login/siswa");
  }

  return <>{children}</>;
}