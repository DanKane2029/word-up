import { Game } from "./components/game";

/**
 * The one route the site has.
 *
 * Kept as a server component so the page shell is prerendered at build time;
 * `Game` opts into the client on its own.
 */
export default function Home() {
  return <Game />;
}
