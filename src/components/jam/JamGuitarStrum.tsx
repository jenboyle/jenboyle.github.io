import { useState } from "react";
import styles from "./JamGuitarStrum.module.css";
import cardStyles from "./JamCard.module.css";
import { strums } from "./strums";
import GroovyButton from "../general/GroovyButton";

function JamGuitarStrum() {
  const [randomPattern, setRandomPattern] = useState(-1);

  const randomNumInRange = (min: number, max: number): number => {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  };

  function handleClick() {
    setRandomPattern(randomNumInRange(0, strums[0].strums.length - 1));
  }

  return (
    <section className={cardStyles.card}>
      <div className={cardStyles.cardHeader}>
        <span className={cardStyles.eyebrow}>02 · Rhythm</span>
        <h2 className={cardStyles.title}>Guitar strum</h2>
      </div>
      <GroovyButton handleClick={handleClick}>Guitar Strum</GroovyButton>
      <div className={cardStyles.result} data-testid="jamStrum">
        {randomPattern > -1 ? (
          <table className={styles.table}>
            <tbody>
              <tr>
                {strums[0].strums[randomPattern].beat
                  .split(",")
                  .map((item, index) => (
                    <td key={index} className={styles.strumcolour}>
                      {item}
                    </td>
                  ))}
              </tr>
              <tr>
                {strums[0].strums[randomPattern].pattern
                  .split(",")
                  .map((item, index) => (
                    <td key={index} className={styles.td}>{`${
                      item === "D" ? "⬇" : ""
                    }${item === "U" ? "🔺" : ""}${
                      item === "G" ? "👻" : ""
                    }`}</td>
                  ))}
              </tr>
            </tbody>
          </table>
        ) : null}
      </div>
    </section>
  );
}
export default JamGuitarStrum;
