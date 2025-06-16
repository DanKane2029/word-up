'use client'
import { Game } from "./components/game";

/**
 * The parent component for the Game. Hosts all functionality for the app.
 * 
 * @returns {JSX.Element}
 */
export default function Home() {
    return <div className="game">
      <Game></Game>
    </div>
}
