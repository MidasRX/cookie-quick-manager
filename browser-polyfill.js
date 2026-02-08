/*
 *  Cookie Quick Manager: An addon to manage (view, search, create, edit,
 *  remove, backup, restore) cookies on Chrome, Brave, and Chromium browsers.
 *  Original Firefox version Copyright (C) 2017-2019 Ysard
 *  Chromium port Copyright (C) 2024
 *
 *  This program is free software: you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation, either version 3 of the License, or
 *  (at your option) any later version.
 *
 *  This program is distributed in the hope that it will be useful,
 *  but WITHOUT ANY WARRANTY; without even the implied warranty of
 *  MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 *  GNU General Public License for more details.
 *
 *  You should have received a copy of the GNU General Public License
 *  along with this program.  If not, see <http://www.gnu.org/licenses/>.
 *
 *  Home: https://github.com/ysard/cookie-quick-manager
 */
'use strict';

/**
 * Browser API Polyfill
 * Provides compatibility layer between Firefox's browser.* API and Chrome's chrome.* API
 * This allows using the browser.* namespace in Chromium-based browsers
 */

// Create the browser namespace if it doesn't exist (Chrome uses 'chrome')
if (typeof browser === 'undefined') {
    var browser = chrome;
}

// Promisify Chrome callback-based APIs
(function(globalScope) {
    
    // Helper to convert callback-based API to Promise-based
    function promisify(fn, context) {
        return function(...args) {
            return new Promise((resolve, reject) => {
                fn.apply(context, [...args, (result) => {
                    if (chrome.runtime.lastError) {
                        reject(new Error(chrome.runtime.lastError.message));
                    } else {
                        resolve(result);
                    }
                }]);
            });
        };
    }

    // Check if APIs need to be wrapped (Chrome doesn't return Promises natively for all APIs)
    const needsPolyfill = !browser.runtime.getBrowserInfo;

    if (needsPolyfill) {
        // Fake getBrowserInfo for Chrome/Brave/Chromium
        browser.runtime.getBrowserInfo = function() {
            return Promise.resolve({
                name: 'Chromium',
                vendor: 'Google',
                version: navigator.userAgent.match(/Chrome\/(\d+)/)?.[1] || '100',
                buildID: ''
            });
        };

        // Fake getPlatformInfo if needed
        if (!browser.runtime.getPlatformInfo) {
            browser.runtime.getPlatformInfo = function() {
                return Promise.resolve({
                    os: navigator.platform.toLowerCase().includes('win') ? 'win' :
                        navigator.platform.toLowerCase().includes('mac') ? 'mac' : 'linux',
                    arch: 'x86-64'
                });
            };
        }
    }

    // Storage API wrapper - Chrome's storage API is already Promise-based in MV3
    // but we need to ensure compatibility
    
    // Extension API - isAllowedIncognitoAccess
    if (browser.extension && !browser.extension.isAllowedIncognitoAccess) {
        browser.extension.isAllowedIncognitoAccess = function() {
            return new Promise((resolve) => {
                chrome.extension.isAllowedIncognitoAccess((allowed) => {
                    resolve(allowed);
                });
            });
        };
    }

    // Tabs API
    if (browser.tabs) {
        const originalQuery = browser.tabs.query;
        if (originalQuery && !originalQuery.toString().includes('Promise')) {
            browser.tabs.query = function(queryInfo) {
                return new Promise((resolve, reject) => {
                    chrome.tabs.query(queryInfo, (tabs) => {
                        if (chrome.runtime.lastError) {
                            reject(new Error(chrome.runtime.lastError.message));
                        } else {
                            resolve(tabs);
                        }
                    });
                });
            };
        }
        
        const originalCreate = browser.tabs.create;
        if (originalCreate && !originalCreate.toString().includes('Promise')) {
            browser.tabs.create = function(createProperties) {
                return new Promise((resolve, reject) => {
                    chrome.tabs.create(createProperties, (tab) => {
                        if (chrome.runtime.lastError) {
                            reject(new Error(chrome.runtime.lastError.message));
                        } else {
                            resolve(tab);
                        }
                    });
                });
            };
        }
    }

    // Windows API
    if (browser.windows) {
        const originalGetCurrent = browser.windows.getCurrent;
        if (originalGetCurrent && !originalGetCurrent.toString().includes('Promise')) {
            browser.windows.getCurrent = function(getInfo) {
                return new Promise((resolve, reject) => {
                    chrome.windows.getCurrent(getInfo || {}, (window) => {
                        if (chrome.runtime.lastError) {
                            reject(new Error(chrome.runtime.lastError.message));
                        } else {
                            resolve(window);
                        }
                    });
                });
            };
        }
        
        const originalCreate = browser.windows.create;
        if (originalCreate && !originalCreate.toString().includes('Promise')) {
            browser.windows.create = function(createData) {
                return new Promise((resolve, reject) => {
                    chrome.windows.create(createData, (window) => {
                        if (chrome.runtime.lastError) {
                            reject(new Error(chrome.runtime.lastError.message));
                        } else {
                            resolve(window);
                        }
                    });
                });
            };
        }
        
        const originalUpdate = browser.windows.update;
        if (originalUpdate && !originalUpdate.toString().includes('Promise')) {
            browser.windows.update = function(windowId, updateInfo) {
                return new Promise((resolve, reject) => {
                    chrome.windows.update(windowId, updateInfo, (window) => {
                        if (chrome.runtime.lastError) {
                            reject(new Error(chrome.runtime.lastError.message));
                        } else {
                            resolve(window);
                        }
                    });
                });
            };
        }
    }

    // Permissions API
    if (browser.permissions) {
        const originalRequest = browser.permissions.request;
        if (originalRequest && !originalRequest.toString().includes('Promise')) {
            browser.permissions.request = function(permissions) {
                return new Promise((resolve, reject) => {
                    chrome.permissions.request(permissions, (granted) => {
                        if (chrome.runtime.lastError) {
                            reject(new Error(chrome.runtime.lastError.message));
                        } else {
                            resolve(granted);
                        }
                    });
                });
            };
        }
        
        const originalRemove = browser.permissions.remove;
        if (originalRemove && !originalRemove.toString().includes('Promise')) {
            browser.permissions.remove = function(permissions) {
                return new Promise((resolve, reject) => {
                    chrome.permissions.remove(permissions, (removed) => {
                        if (chrome.runtime.lastError) {
                            reject(new Error(chrome.runtime.lastError.message));
                        } else {
                            resolve(removed);
                        }
                    });
                });
            };
        }
    }

    // BrowsingData API
    if (browser.browsingData) {
        const originalRemoveLocalStorage = browser.browsingData.removeLocalStorage;
        if (originalRemoveLocalStorage && !originalRemoveLocalStorage.toString().includes('Promise')) {
            browser.browsingData.removeLocalStorage = function(options) {
                return new Promise((resolve, reject) => {
                    chrome.browsingData.removeLocalStorage(options, () => {
                        if (chrome.runtime.lastError) {
                            reject(new Error(chrome.runtime.lastError.message));
                        } else {
                            resolve();
                        }
                    });
                });
            };
        }
    }

    // i18n API - getMessage is synchronous in both
    if (!browser.i18n) {
        browser.i18n = chrome.i18n;
    }
    browser.i18n.getMessage = browser.i18n.getMessage || function(messageName, substitutions) {
        return messageName; // Fallback
    };

})(typeof window !== 'undefined' ? window : self);
