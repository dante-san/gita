// Search and read mode load their code the first time they are opened. When a new version of the site
// is published, the files an open page still points to are gone, so opening them fails until the page
// is loaded again. This does that once, then opens what the reader had tapped.
const RELOADED = "gita-reloaded";
const REOPEN = "gita-reopen";

// The app's main file, named by its content: a different name means a different version
export const appFile = () => document.querySelector('script[type="module"][src]')?.getAttribute("src");

const takeReopen = () => {
  try {
    const name = sessionStorage.getItem(REOPEN);
    sessionStorage.removeItem(REOPEN);
    return name;
  } catch {
    return null;
  }
};
// "find" or "read" if the page was just loaded again to open it, else null
export const reopened = takeReopen();

/**
 * Loads the page again if a newer version is out, and says whether it did.
 * always: also when it is the same version (some browsers never ask for a file again after it failed).
 * Never twice for the same version, so it can't go round in circles.
 */
export async function reloadForNewVersion(name, always = false) {
  try {
    const mine = appFile();
    const mark = `${mine} ${always}`;
    if (!mine || sessionStorage.getItem(RELOADED) === mark) return false;
    const res = await fetch(import.meta.env.BASE_URL, { cache: "no-store" });
    if (!res.ok || (!always && (await res.text()).includes(mine))) return false;
    sessionStorage.setItem(RELOADED, mark);
    sessionStorage.setItem(REOPEN, name);
  } catch {
    return false; // no internet, or nowhere to note that it was done
  }
  window.location.reload();
  return true;
}
