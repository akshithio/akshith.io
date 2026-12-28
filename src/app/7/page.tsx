import HomeLayout from "@/components/pages/root/HomeLayout";
import Spirals from "./Spirals";

export const metadata = {
  title: "7 · Akshith Garapati",
};

export default function Page() {
  return <HomeLayout piece={<Spirals />} />;
}
