/*
 *  Cookie Quick Manager: Internationalization helper
 *  Original Firefox version Copyright (C) 2017-2019 Ysard
 *  Chromium port Copyright (C) 2024
 *
 *  This program is free software: you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation, either version 3 of the License, or
 *  (at your option) any later version.
 */
'use strict';

// Internationalization helper for Chrome/Chromium
(function() {
    // Apply translations to elements with data-i18n attributes
    document.addEventListener('DOMContentLoaded', function() {
        // Translate text content
        document.querySelectorAll('[data-i18n]').forEach(function(element) {
            const messageKey = element.getAttribute('data-i18n');
            const message = chrome.i18n.getMessage(messageKey);
            if (message) {
                element.textContent = message;
            }
        });

        // Translate titles
        document.querySelectorAll('[data-i18n-title]').forEach(function(element) {
            const messageKey = element.getAttribute('data-i18n-title');
            const message = chrome.i18n.getMessage(messageKey);
            if (message) {
                element.title = message;
            }
        });

        // Translate placeholders
        document.querySelectorAll('[data-i18n-placeholder]').forEach(function(element) {
            const messageKey = element.getAttribute('data-i18n-placeholder');
            const message = chrome.i18n.getMessage(messageKey);
            if (message) {
                element.placeholder = message;
            }
        });
    });
})();
