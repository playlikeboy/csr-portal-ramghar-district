/**
 * Demonstration notice shown above every page while demo data is loaded.
 * Kept to one line so it informs without pushing the page down; the short
 * form on phones still states both facts (illustrative data, not official).
 */
export function DemoStrip() {
  return (
    <div className="demo-strip" role="note" aria-label="Demonstration notice">
      <strong>Demonstration environment</strong>
      <span className="demo-strip-full">
        Figures marked “Illustrative Demo Data” are not verified district records. A proposed platform, not an official Government of Jharkhand system.
      </span>
      <span className="demo-strip-short">Illustrative data, not verified records. Not an official government system.</span>
    </div>
  );
}
