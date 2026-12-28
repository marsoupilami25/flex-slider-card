// Loads the last build of Flex Slider Card (npm run watch:ha) in the test Home
// Assistant. The browser keeps the files of www/ for a month: this file never
// changes, and it asks for the card with a new URL at each refresh of the page.
// Copied into www/ by tests/manual/link_config.sh.
import(`/local/flex-slider-card/flex-slider-card.js?t=${Date.now()}`).catch(
  (error) => {
    console.error(
      "Flex Slider Card is not loaded. Build it with: npm run watch:ha",
      error
    );
  }
);
