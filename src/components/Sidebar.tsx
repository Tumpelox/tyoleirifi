import Image from "next/image";
import Link from "next/link";
import valikko from "@/images/menu_background.png";

const Sidebar = () => {
  return (
    <header className="hidden lg:block w-full lg:max-w-72">
      <div className="relative lg:aspect-square sm:aspect-auto w-full p-6 text-white rounded-sm shadow-lg justify-center sm:justify-start flex flex-col items-center overflow-hidden">
        <Image
          src={valikko}
          alt="Valikon taustalla kuva minecraft puusta"
          sizes="(min-width: 808px) 50vw, 100vw"
          fill
          className="dark:brightness-50"
          style={{
            objectFit: "cover",
            position: "absolute",
            zIndex: "-1",
          }}
        />
        <nav
          aria-label="Päävalikko"
          className="flex flex-col sm:flex-row lg:flex-col gap-4 justify-center md:justify-normal text-xl lg:pt-12"
        >
          <Link
            href="/"
            className="drop-shadow-md hover:text-[#ffff39] hover:drop-shadow-xl hover:shadow-black transition-colors"
          >
            Etusivu
          </Link>
          <Link
            href="/kategoriat"
            className="drop-shadow-md hover:text-[#ffff39] hover:drop-shadow-xl hover:shadow-black transition-colors"
          >
            Kategoriat
          </Link>
          <Link
            href="/pelaajat"
            className="drop-shadow-md hover:text-[#ffff39] hover:drop-shadow-xl hover:shadow-black transition-colors"
          >
            Pelaajat
          </Link>
          <Link
            href="https://kartta.työleiri.fi"
            className="drop-shadow-md hover:text-[#ffff39] hover:drop-shadow-xl hover:shadow-black transition-colors"
          >
            Kartta
          </Link>
        </nav>
      </div>
    </header>
  );
};

export default Sidebar;
