import { useState } from "react";
import { spices } from "./spices.ts";
import cardStyles from "./JamCard.module.css";
import GroovyButton from "../general/GroovyButton.tsx";

function JamSpice() {
  const [random, setRandom] = useState(-1);

  const randomNumInRange = (min: number, max: number): number => {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  };

  function handleClick() {
    let nextRand = randomNumInRange(0, spices[0].spices.length - 1);
    while (random === nextRand) {
      nextRand = randomNumInRange(0, spices[0].spices.length - 1);
    }
    setRandom(nextRand);
  }

  return (
    <section className={cardStyles.card}>
      <div className={cardStyles.cardHeader}>
        <span className={cardStyles.eyebrow}>04 · Wild card</span>
        <h2 className={cardStyles.title}>Add some spice</h2>
      </div>
      <GroovyButton handleClick={handleClick}>Spice It Up</GroovyButton>
      <div className={cardStyles.result} data-testid="jamSpiceDiv">
        {random > -1 ? spices[0].spices[random].spice : null}
      </div>
    </section>
  );
}
export default JamSpice;
