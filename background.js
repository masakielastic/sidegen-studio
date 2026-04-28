async function configureSidePanel() {
  try {
    await chrome.sidePanel.setOptions({
      path: "sidepanel.html",
      enabled: true
    });
  } catch (error) {
    console.warn("Failed to configure side panel options.", error);
  }

  try {
    await chrome.sidePanel.setPanelBehavior({
      openPanelOnActionClick: true
    });
  } catch (error) {
    console.warn("Failed to configure action button side panel behavior.", error);
  }
}

chrome.runtime.onInstalled.addListener(() => {
  configureSidePanel();
});

chrome.runtime.onStartup.addListener(() => {
  configureSidePanel();
});

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) return;

  try {
    await chrome.sidePanel.open({ tabId: tab.id });
  } catch (error) {
    console.warn("Failed to open side panel from action button.", error);
  }
});
