// Runs before the first paint. The page is dark unless this visitor chose light. The front page is always dark.
try {
  if (localStorage.getItem("theme") === "light" && (location.pathname !== "/" || location.search || location.hash.startsWith("#db=") || location.hash.startsWith("#api="))) document.documentElement.className = "light";
} catch {}
