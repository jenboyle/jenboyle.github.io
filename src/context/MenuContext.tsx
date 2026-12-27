import {
  createContext,
  useContext,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

type MenuName = "music" | "hobbies" | null;

type MenuContextValue = {
  openMenu: MenuName;
  setOpenMenu: Dispatch<SetStateAction<MenuName>>;
};

const MenuContext = createContext<MenuContextValue | undefined>(undefined);

function MenuProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [openMenu, setOpenMenu] = useState<MenuName>(null);

  return (
    <MenuContext.Provider value={{ openMenu, setOpenMenu }}>
      {children}
    </MenuContext.Provider>
  );
}

function useMenu() {
  const context = useContext(MenuContext);

  if (context === undefined) {
    throw new Error("MenuContext used outside of MenuProvider");
  }

  return context;
}

export { MenuProvider, useMenu };
