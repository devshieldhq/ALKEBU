import { redirect } from "next/navigation";

export default function MerchantDashboardPage() {
  redirect("/simulator?role=merchant");
}
