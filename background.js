/*
 *  Cookie Quick Manager: Background script for Chrome/Brave/Chromium
 *  Original Firefox version Copyright (C) 2017-2019 Ysard
 *  Chromium port Copyright (C) 2024
 *
 *  This program is free software: you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation, either version 3 of the License, or
 *  (at your option) any later version.
 */
'use strict';

// Service Worker for Manifest V3

/*********** Update handlers ***********/
chrome.runtime.onInstalled.addListener((details) => {
    console.log('Extension installed/updated:', details.reason);
    
    // Initialize default settings
    chrome.storage.local.get({
        protected_cookies: {},
        delete_all_on_restart: false,
        prevent_protected_cookies_deletion: true,
        import_protected_cookies: false,
        skin: 'default',
        open_in_new_tab: true,
        display_deletion_alert: true,
        template: 'JSON',
    }).then((items) => {
        // Set defaults if not present
        chrome.storage.local.set(items);
    });
});

/*********** Utils ***********/
function onError(error) {
    console.log({"Error removing/saving cookie:": error});
}

function getHostUrl(cookie) {
    var host_protocol = (cookie.secure) ? 'https://' : 'http://';
    let domain = cookie.domain;
    if (domain.startsWith('.')) {
        domain = domain.substring(1);
    }
    return host_protocol + domain + cookie.path;
}

function get_and_patch_protected_cookies(storage_items) {
    if (!Array.isArray(storage_items.protected_cookies))
        return storage_items.protected_cookies;
    else {
        chrome.storage.local.set({"protected_cookies": {}});
        return {};
    }
}

async function get_all_cookies(storeIds) {
    try {
        if (!storeIds || storeIds.length === 0) {
            const stores = await chrome.cookies.getAllCookieStores();
            storeIds = stores.map(s => s.id);
        }
        
        let allCookies = [];
        for (let storeId of storeIds) {
            const cookies = await chrome.cookies.getAll({storeId: storeId});
            allCookies = allCookies.concat(cookies);
        }
        return allCookies;
    } catch (error) {
        console.error('Error getting cookies:', error);
        return [];
    }
}

async function delete_cookies(cookies, protected_cookies) {
    let deleted = 0;
    for (let cookie of cookies) {
        // Skip protected cookies
        if (cookie.domain in protected_cookies
            && protected_cookies[cookie.domain].indexOf(cookie.name) !== -1)
            continue;

        try {
            await chrome.cookies.remove({
                url: getHostUrl(cookie),
                name: cookie.name,
                storeId: cookie.storeId
            });
            deleted++;
        } catch (error) {
            console.log('Error deleting cookie:', cookie.name, error);
        }
    }
    return deleted;
}

/*********** Initialization ***********/
async function init_options() {
    try {
        const items = await chrome.storage.local.get({
            protected_cookies: {},
            delete_all_on_restart: false,
            prevent_protected_cookies_deletion: true,
        });

        // Load protected_cookies
        const protected_cookies = get_and_patch_protected_cookies(items);
        
        // Store for use in cookie change listener
        await chrome.storage.local.set({ 
            _runtime_protected_cookies: protected_cookies,
            _runtime_prevent_deletion: items.prevent_protected_cookies_deletion 
        });

        // Delete all cookies on startup if option is enabled
        if (items.delete_all_on_restart) {
            setTimeout(async () => {
                const cookies = await get_all_cookies();
                await delete_cookies(cookies, protected_cookies);
                console.log('Startup cookie deletion completed');
            }, 2000);
        }
    } catch (error) {
        console.error('Error initializing options:', error);
    }
}

/*********** Cookie change listener ***********/
chrome.cookies.onChanged.addListener(async (changeInfo) => {
    /* Callback when the cookie store is updated */
    
    try {
        const items = await chrome.storage.local.get({
            _runtime_protected_cookies: {},
            _runtime_prevent_deletion: true,
        });

        const protected_cookies = items._runtime_protected_cookies;
        const prevent_deletion = items._runtime_prevent_deletion;

        // Only protect if option is enabled and cookie was explicitly deleted
        if (prevent_deletion && changeInfo.removed && changeInfo.cause === 'explicit') {
            const cookie = changeInfo.cookie;
            
            // Check if this cookie should be protected
            if (protected_cookies[cookie.domain] === undefined ||
                protected_cookies[cookie.domain].indexOf(cookie.name) === -1) {
                return;
            }

            // Rebuild the cookie
            let params = {
                url: getHostUrl(cookie),
                name: cookie.name,
                value: cookie.value,
                path: cookie.path,
                httpOnly: cookie.httpOnly,
                secure: cookie.secure,
                storeId: cookie.storeId,
            };

            // Handle session cookies
            if (cookie.expirationDate !== undefined) {
                params.expirationDate = cookie.expirationDate;
            }

            // Handle sameSite
            if (cookie.sameSite !== undefined) {
                params.sameSite = cookie.sameSite;
            }

            try {
                const restoredCookie = await chrome.cookies.set(params);
                console.log({"Protected cookie restored:": restoredCookie});
            } catch (error) {
                console.log({"Error restoring protected cookie:": error});
            }
        }
    } catch (error) {
        console.error('Error in cookie change listener:', error);
    }
});

/*********** Storage change listener ***********/
chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;

    if (changes['protected_cookies'] !== undefined) {
        chrome.storage.local.set({ 
            _runtime_protected_cookies: changes.protected_cookies.newValue 
        });
    }

    if (changes['prevent_protected_cookies_deletion'] !== undefined) {
        chrome.storage.local.set({ 
            _runtime_prevent_deletion: changes.prevent_protected_cookies_deletion.newValue 
        });
    }
});

// Initialize on service worker startup
init_options();

console.log('Cookie Quick Manager background service worker started');
