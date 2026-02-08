/*
 *  Cookie Quick Manager: Browser API Polyfill
 *  Original Firefox version Copyright (C) 2017-2019 Ysard
 *  Chromium port Copyright (C) 2024
 *
 *  This program is free software: you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation, either version 3 of the License, or
 *  (at your option) any later version.
 */
'use strict';

/**
 * Minimal Browser API Polyfill for Chromium
 * Chrome MV3 already uses Promises, so we just need to:
 * 1. Create `browser` alias for `chrome`
 * 2. Add missing Firefox-specific APIs as stubs
 */

// Create browser namespace pointing to chrome
if (typeof browser === 'undefined') {
    window.browser = chrome;
}

// Add Firefox-specific APIs that don't exist in Chrome
(function() {
    
    // Fake getBrowserInfo for Chrome/Brave/Chromium
    if (!chrome.runtime.getBrowserInfo) {
        chrome.runtime.getBrowserInfo = function() {
            const ua = navigator.userAgent;
            let name = 'Chrome';
            let version = '100';
            
            if (ua.includes('Brave')) {
                name = 'Brave';
            } else if (ua.includes('Edg/')) {
                name = 'Edge';
                version = ua.match(/Edg\/(\d+)/)?.[1] || version;
            } else if (ua.includes('Chrome/')) {
                version = ua.match(/Chrome\/(\d+)/)?.[1] || version;
            }
            
            return Promise.resolve({
                name: name,
                vendor: 'Google',
                version: version,
                buildID: ''
            });
        };
    }

    // Stub for contextualIdentities (Firefox containers - not available in Chrome)
    if (!chrome.contextualIdentities) {
        chrome.contextualIdentities = {
            query: function() {
                return Promise.resolve([]);
            },
            get: function() {
                return Promise.resolve(null);
            }
        };
    }

    // Stub for privacy.websites.firstPartyIsolate (Firefox FPI - not in Chrome)
    if (!chrome.privacy) {
        chrome.privacy = {
            websites: {
                firstPartyIsolate: {
                    get: function() {
                        return Promise.resolve({ value: false });
                    }
                }
            }
        };
    } else if (!chrome.privacy.websites) {
        chrome.privacy.websites = {
            firstPartyIsolate: {
                get: function() {
                    return Promise.resolve({ value: false });
                }
            }
        };
    } else if (!chrome.privacy.websites.firstPartyIsolate) {
        chrome.privacy.websites.firstPartyIsolate = {
            get: function() {
                return Promise.resolve({ value: false });
            }
        };
    }

    console.log('Browser polyfill loaded for Chromium');
})();
