/* LockTier standalone domain mode — progressive enhancement, zero dependencies.
   Sets data-locktier-domain="standalone" on <html> when LockTier is hosted on a
   standalone cybersecurity domain (locktier.dev / locktier.security, with or
   without www) or previewed with ?standalone=1. On opendkg.org the attribute is
   absent, so the full /locktier/ navigation and all page links stay intact. */
(function () {
  "use strict";

  var STANDALONE_HOSTS = {
    "locktier.dev": true,
    "www.locktier.dev": true,
    "locktier.security": true,
    "www.locktier.security": true
  };

  var root = document.documentElement;
  if (!root) return;

  var loc = (typeof window !== "undefined" && window.location) || {};
  var host = String(loc.hostname || "").toLowerCase().replace(/\.$/, "");
  var search = String(loc.search || "");
  var queryFlag = /(?:^|[?&])standalone=1(?:&|$)/.test(search);
  var isStandalone = queryFlag || Object.prototype.hasOwnProperty.call(STANDALONE_HOSTS, host);

  if (isStandalone) {
    root.setAttribute("data-locktier-domain", "standalone");
  } else {
    root.removeAttribute("data-locktier-domain");
  }
})();
