import HomeLayout from "@/components/pages/root/HomeLayout";
import Landscape from "./Landscape";

export const metadata = {
  title: "5 · Akshith Garapati",
};

export default function Page() {
  return <HomeLayout piece={<Landscape />} />;
}
