import { useState } from "react";
import { allKeys } from "../allKeys";
import GroovyButton from "../general/GroovyButton";
import { Link } from "react-router-dom";
import styles from "./JamCard.module.css";

function JamKey() {
  const [randomKey, setRandomKey] = useState(-1);

  const randomNumInRange = (min: number, max: number): number => {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  };

  function handleClick() {
    setRandomKey(randomNumInRange(0, 29));
  }

  return (
    <section className={styles.card}>
      <div className={styles.cardHeader}>
        <span className={styles.eyebrow}>01 · Tonality</span>
        <h2 className={styles.title}>Choose a key</h2>
      </div>
      <GroovyButton handleClick={handleClick}>Key Generator</GroovyButton>
      <div className={styles.result} data-testid="jamKeyDiv">
        {randomKey > -1 ? (
          allKeys[0].keys[randomKey].link ? (
            <Link
              to={`/?jamkey=${allKeys[0].keys[randomKey].link}`}
              state={{ selkey: allKeys[0].keys[randomKey].link }}
            >
              {allKeys[0].keys[randomKey].key}
            </Link>
          ) : (
            allKeys[0].keys[randomKey].key
          )
        ) : null}
      </div>
    </section>
  );
}
export default JamKey;
