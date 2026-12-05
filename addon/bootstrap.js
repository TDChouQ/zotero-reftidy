/* ChemSub bootstrap (Zotero 7+) */
var ChemSubPlugin;

function install() {}
function uninstall() {}

async function startup({ id, version, rootURI }) {
  await Zotero.initializationPromise;
  Services.scriptloader.loadSubScript(rootURI + 'chemsub.js');
  Services.scriptloader.loadSubScript(rootURI + 'plugin.js');
  ChemSubPlugin.init({ id, version, rootURI });
  for (const win of Zotero.getMainWindows()) ChemSubPlugin.addMenus(win);
}

function onMainWindowLoad({ window }) {
  ChemSubPlugin && ChemSubPlugin.addMenus(window);
}

function onMainWindowUnload({ window }) {
  ChemSubPlugin && ChemSubPlugin.removeMenus(window);
}

function shutdown() {
  if (!ChemSubPlugin) return;
  for (const win of Zotero.getMainWindows()) ChemSubPlugin.removeMenus(win);
  ChemSubPlugin.shutdown();
  ChemSubPlugin = undefined;
}
