import HomeLayout from "@/components/pages/root/HomeLayout";
import AsciiTree from "./AsciiTree";

export const metadata = { title: "3 · Akshith Garapati" };

export default function Page() {
  return <HomeLayout piece={<AsciiTree />} />;
}
