import Image from "next/image";
import Link from "next/link";
import logo from "@/images/tyoleirifi.png";
import Sidebar from "./Sidebar";
import MobileNav from "./MobileNav";

interface LayoutWrapperProps {
  children: React.ReactNode;
}

const LayoutWrapper = ({ children }: LayoutWrapperProps) => {
  return (
    <>
      <MobileNav />
      <div
        className="backdrop-blur-sm"
        style={{
          position: "fixed",
          height: "101vh",
          zIndex: "-9",
          width: "100%",
        }}
      />
      <div className="w-full flex flex-col items-center px-2 sm:px-4 py-6 gap-4">
        <Link href="/">
          <Image
            src={logo}
            className="max-h-[3rem] lg:max-h-[5rem] w-auto object-contain brightness-110 dark:brightness-90"
            alt="Minecraft yhteisöpalvelimen logo"
          />
        </Link>

        <div className="w-full h-fit z-10 flex flex-col lg:flex-row lg:justify-center gap-8">
          <Sidebar />
          <main className="@container w-full h-fit min-h-60 py-4 px-4 sm:py-6 sm:px-6 lg:py-8 lg:px-8 flex flex-col gap-5 relative rounded-sm bg-white/80 dark:bg-[#0e0e0ed6] backdrop-blur-sm dark:backdrop-grayscale-0 overflow-hidden text-tumma dark:text-[#db9c5a] max-w-7xl">
            {children}
          </main>
        </div>
      </div>
    </>
  );
};

export default LayoutWrapper;
