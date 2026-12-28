import HomeLayout from "@/components/pages/root/HomeLayout";
import SlimeMold from "./slime-mold";

export const metadata = {
  title: "6 · Akshith Garapati",
};

export default function Page() {
  return <HomeLayout piece={<SlimeMold />} />;
}
