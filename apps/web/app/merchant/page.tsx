import { redirect } from "next/navigation";

export default function MerchantPage() {
  redirect("/simulator?role=merchant");
}
