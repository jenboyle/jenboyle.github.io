import { NavLink } from "react-router-dom";
import commonStyles from "../components/general/GroovyStyles.module.css";
import styles from "./PageNav.module.css";
import { CgClose } from "react-icons/cg";
import { FaGrinHearts } from "react-icons/fa";
import { GiGuitarBassHead } from "react-icons/gi";
// import { LuListMusic } from "react-icons/lu";
import { useState } from "react";
import { useTool } from "../context/ToolContext";
import { createPortal } from "react-dom";

function PageNav() {
  const [openMenu, setOpenMenu] = useState<"music" | "hobbies" | null>(null);
  const { dronePlaying, toggleDronePlaying } = useTool();

  function toggleMenu(menu: "music" | "hobbies") {
    setOpenMenu((current) => (current === menu ? null : menu));
  }

  function handleNavChange() {
    if (dronePlaying) {
      toggleDronePlaying();
    }
  }

  function hideExcess() {
    setOpenMenu(null);
  }
  return (
    <nav className={styles.nav}>
      <ul className={styles.navmain} onClick={handleNavChange}>
        <li>
          <NavLink reloadDocument to="/" onClick={hideExcess}>
            Bass Theory
          </NavLink>
        </li>
        <li>
          <NavLink to="/transcriptions" onClick={hideExcess}>
            Transcriptions
          </NavLink>
        </li>

        <li>
          <NavLink to="/jam_time" onClick={hideExcess}>
            Jam Time
          </NavLink>
        </li>

        <li>
          <button
            type="button"
            className={styles.bassIcon}
            onClick={() => toggleMenu("music")}
            aria-label="Music menu"
            aria-expanded={openMenu === "music"}
          >
            {openMenu === "music" ? <CgClose /> : <GiGuitarBassHead />}
          </button>
        </li>
        <li>
          <button
            type="button"
            className={styles.bassIcon}
            onClick={() => toggleMenu("hobbies")}
            aria-label="Hobbies menu"
            aria-expanded={openMenu === "hobbies"}
          >
            {openMenu === "hobbies" ? <CgClose /> : <FaGrinHearts />}
          </button>
        </li>
      </ul>
      {openMenu === "music" &&
        createPortal(
          <div className={`${commonStyles.overlay} ${styles.menuOverlay}`}>
            <ul onClick={handleNavChange} className={styles.excessnav}>
              <li>
                <button
                  type="button"
                  className={styles.closeMenu}
                  onClick={hideExcess}
                  aria-label="Close music menu"
                >
                  <CgClose />
                </button>
              </li>
              <li onClick={hideExcess}>
                <NavLink to="/about_me">About Me</NavLink>
              </li>
              <li onClick={hideExcess}>
                <NavLink reloadDocument to="/blogs">
                  Blogs
                </NavLink>
              </li>
              <li onClick={hideExcess}>
                <NavLink to="/cubase">Cubase</NavLink>
              </li>

              <li onClick={hideExcess}>
                <NavLink to="/bass_vault">Bass Vault</NavLink>
              </li>
              <li onClick={hideExcess}>
                <NavLink to="/my_gear">Gear</NavLink>
              </li>
              <li onClick={hideExcess}>
                <NavLink to="/improvisation">Improvisation</NavLink>
              </li>

              <li onClick={hideExcess}>
                <NavLink to="/my_content">My Content</NavLink>
              </li>
              <li onClick={hideExcess}>
                <NavLink to="/percussion">Percussion</NavLink>
              </li>
              <li onClick={hideExcess}>
                <NavLink to="/practice_plan">Practice Plan</NavLink>
              </li>
              <li onClick={hideExcess}>
                <NavLink to="/tips">Tips</NavLink>
              </li>
            </ul>
          </div>,
          document.body,
        )}
      {openMenu === "hobbies" &&
        createPortal(
          <div className={`${commonStyles.overlay} ${styles.menuOverlay}`}>
            <ul onClick={handleNavChange} className={styles.excessnav}>
              <li>
                <button
                  type="button"
                  className={styles.closeMenu}
                  onClick={hideExcess}
                  aria-label="Close hobbies menu"
                >
                  <CgClose />
                </button>
              </li>
              <li onClick={hideExcess}>
                <NavLink to="/cleaning_planner">Cleaning Planner</NavLink>
              </li>
              <li onClick={hideExcess}>
                <NavLink reloadDocument to="/games">
                  Games
                </NavLink>
              </li>
              <li onClick={hideExcess}>
                <NavLink to="/groovy_designs">Groovy Designs</NavLink>
              </li>
              <li onClick={hideExcess}>
                <NavLink to="/groovy_nail_designer">
                  Groovy Nail Designer
                </NavLink>
              </li>
              <li onClick={hideExcess}>
                <NavLink to="/keys">Keys</NavLink>
              </li>
            </ul>
          </div>,
          document.body,
        )}
    </nav>
  );
}
export default PageNav;
