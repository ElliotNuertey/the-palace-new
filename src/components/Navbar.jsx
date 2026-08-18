import { useState } from "react";
import { Link, NavLink } from "react-router";

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    { name: "Home", path: "/" },
    { name: "Rooms", path: "/rooms" },
    { name: "Facilities", path: "/facilities" },
    { name: "About", path: "/about" },
    { name: "Contact", path: "/contact" },
  ];

  const closeMenu = () => {
    setMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
        <Link to="/" onClick={closeMenu} className="group">
          <div className="text-2xl font-bold tracking-tight text-[#142d4c]">
            The Palace
            <span className="text-[#f95959]"> New</span>
          </div>

          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-slate-500">
            Stay • Celebrate • Relax
          </p>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `text-sm font-medium transition ${
                  isActive
                    ? "text-[#f95959]"
                    : "text-slate-700 hover:text-[#f95959]"
                }`
              }
            >
              {item.name}
            </NavLink>
          ))}

          <Link
            to="/booking"
            className="rounded-full bg-[#142d4c] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#f95959]"
          >
            Book Now
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          className="rounded-lg border border-slate-200 p-2 text-[#142d4c] md:hidden"
          aria-label="Toggle navigation"
        >
          <div className="space-y-1.5">
            <span className="block h-0.5 w-6 bg-current"></span>
            <span className="block h-0.5 w-6 bg-current"></span>
            <span className="block h-0.5 w-6 bg-current"></span>
          </div>
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-5 py-5 md:hidden">
          <nav className="flex flex-col gap-4">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={closeMenu}
                className={({ isActive }) =>
                  `py-2 text-sm font-medium ${
                    isActive ? "text-[#f95959]" : "text-slate-700"
                  }`
                }
              >
                {item.name}
              </NavLink>
            ))}

            <Link
              to="/booking"
              onClick={closeMenu}
              className="mt-2 rounded-full bg-[#142d4c] px-6 py-3 text-center text-sm font-semibold text-white"
            >
              Book Now
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}

export default Navbar;