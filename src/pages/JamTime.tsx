import GroovyTools from "../components/groovytools/GroovyTools";
import JamGuitarStrum from "../components/jam/JamGuitarStrum";
import JamKey from "../components/jam/JamKey";
import JamProgression from "../components/jam/JamProgression";
import JamSpice from "../components/jam/JamSpice";
import styles from "./JamTime.module.css";

function JamTime() {
  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.heading}>
          <p className={styles.eyebrow}>Practice room</p>
          <h1 className={styles.title}>Jam Time</h1>
          <p className={styles.subtitle}>Set a drone to jam over.</p>
        </div>
        <div className={styles.drone}>
          <GroovyTools
            key="./audio/drones/drone_c.mp3"
            drone="./audio/drones/drone_c.mp3"
          />
        </div>
      </header>

      <div className={styles.grid}>
        <JamKey />
        <JamGuitarStrum />
        <JamProgression />
        <JamSpice />
      </div>
    </div>
  );
}
export default JamTime;
