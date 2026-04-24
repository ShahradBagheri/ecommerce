import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";

// Assume these icons are imported from an icon library
import {
  ChevronDownIcon,
  HorizontaLDots,
  GridIcon,
  FolderIcon,
  BoxCubeIcon,
  TableIcon,
  BoxIcon,
  BoxIconLine,
  ListIcon,
  GroupIcon,
  DollarLineIcon,
  ShootingStarIcon,
  PlugInIcon,
} from "../icons";
import { useSidebar } from "../context/SidebarContext";
import { apiService, StoreSettingsResponse } from "../services/apiService";

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  subItems?: { name: string; path: string; pro?: boolean; new?: boolean }[];
};

const navItems: NavItem[] = [
  {
    icon: <GridIcon />,
    name: "Dashboard",
    path: "/",
  },
  {
    icon: <PlugInIcon />,
    name: "Store Management",
    path: "/store-management",
  },
  {
    icon: <FolderIcon />,
    name: "Category",
    subItems: [
      { name: "Category", path: "/category", pro: false },
      { name: "Subcategory", path: "/subcategory", pro: false },
    ],
  },
  {
    icon: <BoxCubeIcon />,
    name: "Unit",
    path: "/unit",
  },
  {
    icon: <ListIcon />,
    name: "Product Management",
    subItems: [
      { name: "Products", path: "/product", pro: false },
      { name: "Product Variant", path: "/product-variant", pro: false },
      { name: "Product Price", path: "/product-price", pro: false },
    ],
  },
  {
    icon: <TableIcon />,
    name: "Product Stock",
    subItems: [
      { name: "Product Stock", path: "/product-stock", pro: false },
      { name: "Movement Type", path: "/movement-type", pro: false },
      { name: "Stock Movement", path: "/stock-movement", pro: false },
    ],
  },
  {
    icon: <DollarLineIcon />,
    name: "Sales",
    subItems: [
      { name: "Orders", path: "/order", pro: false },
      { name: "Invoices", path: "/invoice", pro: false },
    ],
  },
  {
    icon: <ShootingStarIcon />,
    name: "Showcase Item",
    path: "/showcase-item",
  },
];

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const location = useLocation();

  const [openSubmenu, setOpenSubmenu] = useState<{
    type: "main" | "others";
    index: number;
  } | null>(null);
  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>(
    {}
  );
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [storeSettings, setStoreSettings] = useState<StoreSettingsResponse | null>(null);

  // const isActive = (path: string) => location.pathname === path;
  const isActive = useCallback(
    (path: string) => location.pathname === path,
    [location.pathname]
  );

  useEffect(() => {
    const loadStoreSettings = async () => {
      try {
        const settings = await apiService.loadStoreSettings();
        setStoreSettings(settings);
      } catch (error) {
        console.error("Error loading store settings:", error);
      }
    };

    loadStoreSettings();
  }, []);

  const getLogoUrl = () => {
    if (!storeSettings) return "/images/logo/logo.svg";
    return storeSettings.logoUrl ? apiService.getImageUrl(storeSettings.logoUrl) : "/images/logo/logo.svg";
  };

  const getDarkLogoUrl = () => {
    if (!storeSettings) return "/images/logo/logo-dark.svg";
    return storeSettings.darkLogoUrl ? apiService.getImageUrl(storeSettings.darkLogoUrl) : "/images/logo/logo-dark.svg";
  };

  const getLogoIconUrl = () => {
    if (!storeSettings) return "/images/logo/logo-icon.svg";
    return storeSettings.logoUrl ? apiService.getImageUrl(storeSettings.logoUrl) : "/images/logo/logo-icon.svg";
  };

  const getDarkLogoIconUrl = () => {
    if (!storeSettings) return "/images/logo/logo-icon.svg";
    return storeSettings.darkLogoUrl ? apiService.getImageUrl(storeSettings.darkLogoUrl) : "/images/logo/logo-icon.svg";
  };

  useEffect(() => {
    if (openSubmenu !== null) {
      const key = `${openSubmenu.type}-${openSubmenu.index}`;
      if (subMenuRefs.current[key]) {
        setSubMenuHeight((prevHeights) => ({
          ...prevHeights,
          [key]: subMenuRefs.current[key]?.scrollHeight || 0,
        }));
      }
    }
  }, [openSubmenu]);

  const handleSubmenuToggle = (index: number, menuType: "main" | "others") => {
    setOpenSubmenu((prevOpenSubmenu) => {
      if (
        prevOpenSubmenu &&
        prevOpenSubmenu.type === menuType &&
        prevOpenSubmenu.index === index
      ) {
        return null;
      }
      return { type: menuType, index };
    });
  };

  const renderMenuItems = (items: NavItem[], menuType: "main" | "others") => (
    <ul className="flex flex-col gap-4">
      {items.map((nav, index) => (
        <li key={nav.name}>
          {nav.subItems ? (
            <button
              onClick={() => handleSubmenuToggle(index, menuType)}
              className={`menu-item group ${
                openSubmenu?.type === menuType && openSubmenu?.index === index
                  ? "menu-item-active"
                  : "menu-item-inactive"
              } cursor-pointer ${
                !isExpanded && !isHovered
                  ? "lg:justify-center"
                  : "lg:justify-start"
              }`}
            >
              <span
                className={`menu-item-icon-size  ${
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? "menu-item-icon-active"
                    : "menu-item-icon-inactive"
                }`}
              >
                {nav.icon}
              </span>
              {(isExpanded || isHovered || isMobileOpen) && (
                <span className="menu-item-text">{nav.name}</span>
              )}
              {(isExpanded || isHovered || isMobileOpen) && (
                <ChevronDownIcon
                  className={`ml-auto w-5 h-5 transition-transform duration-200 ${
                    openSubmenu?.type === menuType &&
                    openSubmenu?.index === index
                      ? "rotate-180 text-brand-500"
                      : ""
                  }`}
                />
              )}
            </button>
          ) : (
            nav.path && (
              <Link
                to={nav.path}
                className={`menu-item group ${
                  isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"
                }`}
              >
                <span
                  className={`menu-item-icon-size ${
                    isActive(nav.path)
                      ? "menu-item-icon-active"
                      : "menu-item-icon-inactive"
                  }`}
                >
                  {nav.icon}
                </span>
                {(isExpanded || isHovered || isMobileOpen) && (
                  <span className="menu-item-text">{nav.name}</span>
                )}
              </Link>
            )
          )}
          {nav.subItems && (isExpanded || isHovered || isMobileOpen) && (
            <div
              ref={(el) => {
                subMenuRefs.current[`${menuType}-${index}`] = el;
              }}
              className="overflow-hidden transition-all duration-300"
              style={{
                height:
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? `${subMenuHeight[`${menuType}-${index}`]}px`
                    : "0px",
              }}
            >
              <ul className="mt-2 space-y-1 ml-9">
                {nav.subItems.map((subItem) => (
                  <li key={subItem.name}>
                    <Link
                      to={subItem.path}
                      className={`menu-dropdown-item ${
                        isActive(subItem.path)
                          ? "menu-dropdown-item-active"
                          : "menu-dropdown-item-inactive"
                      }`}
                    >
                      {subItem.name}
                      <span className="flex items-center gap-1 ml-auto">
                        {subItem.new && (
                          <span
                            className={`ml-auto ${
                              isActive(subItem.path)
                                ? "menu-dropdown-badge-active"
                                : "menu-dropdown-badge-inactive"
                            } menu-dropdown-badge`}
                          >
                            new
                          </span>
                        )}
                        {subItem.pro && (
                          <span
                            className={`ml-auto ${
                              isActive(subItem.path)
                                ? "menu-dropdown-badge-active"
                                : "menu-dropdown-badge-inactive"
                            } menu-dropdown-badge`}
                          >
                            pro
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <aside
      className={`fixed mt-16 flex flex-col lg:mt-0 top-0 px-5 left-0 bg-white dark:bg-gray-900 dark:border-gray-800 text-gray-900 h-screen transition-all duration-300 ease-in-out z-50 border-r border-gray-200 
        ${
          isExpanded || isMobileOpen
            ? "w-[290px]"
            : isHovered
            ? "w-[290px]"
            : "w-[90px]"
        }
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={`py-8 flex ${
          !isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
        }`}
      >
        <Link to="/">
          {isExpanded || isHovered || isMobileOpen ? (
            <>
              <img
                className="dark:hidden max-w-24 object-contain"
                src={getLogoUrl()}
                alt="Logo"
                width={150}
                height={40}
              />
              <img
                className="hidden dark:block max-w-24 object-contain"
                src={getDarkLogoUrl()}
                alt="Logo"
                width={150}
                height={40}
              />
            </>
          ) : (
            <>
              <img
                className="dark:hidden max-w-6 object-contain"
                src={getLogoIconUrl()}
                alt="Logo"
                width={32}
                height={32}
              />
              <img
                className="hidden dark:block max-w-6 object-contain"
                src={getDarkLogoIconUrl()}
                alt="Logo"
                width={32}
                height={32}
              />
            </>
          )}
        </Link>
      </div>
      <div className="flex flex-col overflow-y-auto duration-300 ease-linear no-scrollbar">
        <nav className="mb-6">
          <div className="flex flex-col gap-4">
            <div>
              <h2
                className={`mb-4 text-xs uppercase flex leading-[20px] text-gray-400 ${
                  !isExpanded && !isHovered
                    ? "lg:justify-center"
                    : "justify-start"
                }`}
              >
                {isExpanded || isHovered || isMobileOpen ? (
                  "Menu"
                ) : (
                  <HorizontaLDots className="size-6" />
                )}
              </h2>
              {renderMenuItems(navItems, "main")}
            </div>
          </div>
        </nav>
      </div>
    </aside>
  );
};

export default AppSidebar;
