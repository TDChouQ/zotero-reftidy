/* RefTidy bootstrap (Zotero 7+) */
var RefTidyPlugin;
var chromeHandle;

function install() {}
function uninstall() {}

async function startup({ id, version, rootURI }) {
  await Zotero.initializationPromise;
  // chrome://reftidy/content/ for the preview dialog
  const aomStartup = Cc['@mozilla.org/addons/addon-manager-startup;1'].getService(Ci.amIAddonManagerStartup);
  chromeHandle = aomStartup.registerChrome(Services.io.newURI(rootURI + 'manifest.json'), [
    ['content', 'reftidy', rootURI + 'content/'],
  ]);
  // ignoreCache: the script URL stays the same across versions (jar:…/reftidy@tdcq.local.xpi!/plugin.js), so after an
  // update Firefox's script cache could otherwise keep running the previous version's code
  for (const f of ['i18n.js', 'subscript.js', 'abbrev.js', 'plugin.js']) {
    Services.scriptloader.loadSubScriptWithOptions(rootURI + f, { target: globalThis, ignoreCache: true });
  }
  await RefTidyPlugin.init({ id, version, rootURI });
  for (const win of Zotero.getMainWindows()) RefTidyPlugin.addMenus(win);
}

function onMainWindowLoad({ window }) {
  RefTidyPlugin && RefTidyPlugin.addMenus(window);
}

function onMainWindowUnload({ window }) {
  RefTidyPlugin && RefTidyPlugin.removeMenus(window);
}

function shutdown() {
  if (chromeHandle) { chromeHandle.destruct(); chromeHandle = null; }
  if (!RefTidyPlugin) return;
  for (const win of Zotero.getMainWindows()) RefTidyPlugin.removeMenus(win);
  RefTidyPlugin.shutdown();
  RefTidyPlugin = undefined;
}
