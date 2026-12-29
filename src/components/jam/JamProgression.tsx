import { useState } from "react";
import styles from "./JamGuitarStrum.module.css";
import cardStyles from "./JamCard.module.css";
import { progressions } from "./progressions";
import GroovyButton from "../general/GroovyButton";

function JamProgression() {
  const [randomPattern, setRandomPattern] = useState(-1);

  const randomNumInRange = (min: number, max: number): number => {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  };

  function handleClick() {
    setRandomPattern(
      randomNumInRange(0, progressions[0].progressions.length - 1),
    );
  }

  return (
    <section className={cardStyles.card}>
      <div className={cardStyles.cardHeader}>
        <span className={cardStyles.eyebrow}>03 · Structure</span>
        <h2 className={cardStyles.title}>Build a progression</h2>
      </div>
      <GroovyButton handleClick={handleClick}>Guitar Progression</GroovyButton>
      <div className={cardStyles.result} data-testid="jamProgDiv">
        {randomPattern > -1 ? (
          <table className={styles.table}>
            <tbody>
              <tr>
                {progressions[0].progressions[randomPattern].progression
                  .split(",")
                  .map((item, index) => (
                    <td key={index} className={styles.strumcolour}>
                      {item}
                    </td>
                  ))}
              </tr>
              <tr>
                {progressions[0].progressions[randomPattern].num
                  .split(",")
                  .map((item, index) => (
                    <td key={index} className={styles.td}>
                      {item}
                    </td>
                  ))}
              </tr>
            </tbody>
          </table>
        ) : null}
      </div>
    </section>
  );
}
export default JamProgression;
