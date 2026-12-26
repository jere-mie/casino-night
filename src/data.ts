export const games = [
  ["roulette", "Roulette", "Spin the wheel and call your number."],
  ["horses", "Horse Racing", "Pick your horse and cheer it home."],
  ["dice", "Dice Table", "Roll the dice across six game modes."],
  ["plinko", "Plinko", "Drop the ball and watch it bounce."],
  ["prize", "Prize Wheel", "Spin for custom prizes and surprises."],
  ["baccarat", "Baccarat", "Back Player, Banker or a tie."],
  ["blackjack", "Blackjack", "Take on the dealer as a team."],
  ["higher", "Higher or Lower", "Call the next card and build a streak."],
  ["dragon", "Dragon Tiger", "Two cards. Highest rank wins."],
  ["keno", "Keno", "Pick your numbers for the 20-ball draw."],
  ["war", "Casino War", "Beat the house or go to war."],
  ["drop", "The Money Drop", "Protect your stack over five rounds."],
  ["bingo", "Bingo", "Call the balls and fill a line."],
  ["cherry", "Cherry Club", "Spin a classic three-reel machine."],
  ["vault", "Emerald Vault", "Chase wilds, stars and free spins."],
] as const;
export const rules = [
  "Place physical chips before spinning. Straight up pays 35 to 1, split 17, street 11, corner 8 and six line 5 to 1. Dozens and columns pay 2 to 1. Red or black, odd or even and low or high pay even. Green pockets lose all these outside bets.",
  "Choose a horse before the gates open. Decimal odds include your stake. Multiply your chips by the listed odds for the total return if your horse wins. Percentages and odds are rounded.",
  "Choose a mode and settle chips by agreement. Craps follows pass line rules. Sic Bo uses the small and big bets. Over or Under loses on seven. Doubles requires a matching pair. Custom Dice counts faces at or above your target.",
  "Choose a release position and drop one or several balls. Each slot shows the total return per chip or a custom prize. Risk presets change the prizes. The path depends on collisions and the starting position.",
  "Edit the slices before spinning. A weight of two gives twice the chance of a weight of one. Elimination removes each selected entry until one champion remains.",
  "Choose Player, Banker or Tie. Aces count 1 and tens and faces count 0. Only the last digit counts. An initial 8 or 9 ends play. Otherwise Player draws on 0–5 and Banker follows the third-card table. Player pays 1 to 1, Banker 19 to 20, Tie 8 to 1. A tie pushes both main bets.",
  "Vote aloud and have one person play your shared hand. Hit for a card, stand to finish, or double the stake on your first two cards for one final draw. Dealer stands on all 17s. Over 21 busts. A two-card 21 beats other 21s and pays 3 to 2. Other wins pay 1 to 1, ties push. Dealer only uses a separate virtual deck while everyone plays their own physical cards.",
  "Aces are high. Choose higher or lower before each reveal. Equal ranks push and keep the streak. Bank the run to record your streak or risk it on the next card. A miss ends the run. Each run uses a fresh deck.",
  "Choose Dragon, Tiger or Tie. Aces are low and suits are equal. The higher rank pays 1 to 1. A tie pays 8 to 1 on Tie and costs half the stake on either side.",
  "Mark up to ten numbers on paper or on the shared board. Draw 20 different balls from 1–80. Count matches for each ticket. For a party pool, everyone marks the same number of picks and the most matches split the pot.",
  "Highest card wins, aces high. Win even chips or, on a tie, surrender half your stake or match it to go to war. Three cards are burned and a new pair dealt. At war a player win or tie returns both stakes plus one original stake. A dealer win takes both.",
  "Start with 100 party chips. Divide them among three or fewer of four doors. One random door opens each round and any chips on it are lost. Bank what survives after five rounds. Play as a team, or compare scores across turns.",
  "Print cards before play. Cross out each called number. The centre is free. First complete row, column or diagonal wins. Check the claim against the board and split ties. Use New game to empty the board.",
  "Classic pays on the centre row. Lines adds more paths. Match three, or collect one or two cherries from the left. Ways requires three matching symbols across consecutive reels in any row. The paytable shows returns for your selected stake.",
  "Match three or more symbols starting at the left. Crowns are wild for gems. Classic plays five lines. Lines lets you select up to 50. Ways counts each matching combination on consecutive reels. Stars pay separately when bonuses are on. Open the paytable for values and bonus rules.",
];
export const shortcuts =
  "Space to play · M for sound · F for fullscreen · H for lobby · R to reset · Esc to close";

// Keep asset numbers and saved game histories stable after retiring the old race at 12.
export const gameId = (position: number) =>
  position >= 12 ? position + 1 : position;
