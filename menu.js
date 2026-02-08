/*
 *  Cookie Quick Manager: Menu popup script
 *  Original Firefox version Copyright (C) 2017-2019 Ysard
 *  Chromium port Copyright (C) 2024
 *
 *  This program is free software: you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation, either version 3 of the License, or
 *  (at your option) any later version.
 */
'use strict';

// IIFE - Immediately Invoked Function Expression
(function(mycode) {
    mycode(window.vAPI, window, document);
}(function(vAPI, window, document) {

    document.addEventListener("DOMContentLoaded", function(event) {

        /*********** Events attached to UI elements ***********/
        var menu_links = document.getElementsByTagName('a');
        
        for(var i = 0, len = menu_links.length; i < len; i++) {
            let element = menu_links[i];
            let id = element.id;

            if (id === "search_cookie_manager") {
                element.onclick = function() {
                    let createData = {
                        type: "panel",
                        url: "cookies.html?parent_url=" + encodeURIComponent(current_tab.url),
                    };
                    createWindow(createData);
                };
            }
            else if (id === "simple_cookie_manager") {
                element.onclick = function() {
                    let createData = {
                        type: "panel",
                        url: "cookies.html?parent_url=",
                    };
                    createWindow(createData);
                };
            }
            else if (id === "delete_current_cookies") {
                element.onclick = function() {
                    let params = {
                        url: current_tab.url,
                    };
                    delete_cookies(params);
                };
            }
            else if (id === "delete_context_cookies") {
                element.onclick = function() {
                    chrome.storage.local.get({
                        display_deletion_alert: true,
                    }).then((items) => {
                        if (items.display_deletion_alert) {
                            let deletion_confirmed = window.confirm(
                                `Delete all ${cookies_context_number} cookies?`
                            );
                            if (!deletion_confirmed) return;
                        }
                        let params = {};
                        delete_cookies(params);
                    });
                };
            }
            else if (id === "delete_current_localstorage") {
                element.onclick = function() {
                    try {
                        let hostname = (new URL(current_tab.url)).hostname;
                        chrome.browsingData.removeLocalStorage({
                            origins: [`https://${hostname}`, `http://${hostname}`]
                        }).then(() => {
                            window.close();
                        });
                    } catch (e) {
                        console.error('Error removing localStorage:', e);
                        window.close();
                    }
                };
            }
            else if (id === "options") {
                element.onclick = function() {
                    chrome.runtime.openOptionsPage();
                    window.close();
                };
            }
        }

        /*********** Initializations ***********/
        init_ui();

    }, false);

    /*********** Utils ***********/
    async function delete_cookies(params) {
        try {
            const cookies = await chrome.cookies.getAll(params);
            
            for (const cookie of cookies) {
                let url = (cookie.secure ? 'https://' : 'http://');
                let domain = cookie.domain.startsWith('.') ? cookie.domain.substring(1) : cookie.domain;
                url += domain + cookie.path;
                
                await chrome.cookies.remove({
                    url: url,
                    name: cookie.name,
                });
            }
            window.close();
        } catch (error) {
            console.error('Error deleting cookies:', error);
            window.close();
        }
    }

    async function getActiveTab() {
        const tabs = await chrome.tabs.query({currentWindow: true, active: true});
        return tabs[0];
    }

    function createWindow(createData) {
        chrome.storage.local.get(["addonSize", "open_in_new_tab"])
        .then((items) => {
            // Open new tab (default behavior)
            if (items.open_in_new_tab === undefined || items.open_in_new_tab === true) {
                chrome.tabs.create({url: createData.url}).then(() => {
                    console.log("Tab created");
                    window.close();
                }).catch((err) => {
                    console.error("Error creating tab:", err);
                    window.close();
                });
                return;
            }

            // Open new window
            let height = (vAPI && vAPI.optimal_window_height) || 600;
            let width = (vAPI && vAPI.optimal_window_width) || 900;

            if (items.addonSize !== undefined && items.addonSize.width >= 768 && items.addonSize.height >= height) {
                height = items.addonSize.height;
                width = items.addonSize.width;
            }

            createData.width = width;
            createData.height = height;
            createData.url += "&type=window";
            createData.type = "popup";

            chrome.windows.create(createData).then((new_window) => {
                console.log("Window created:", new_window);
                window.close();
            }).catch((err) => {
                console.error("Error creating window:", err);
                window.close();
            });
        }).catch((err) => {
            // Fallback: just open in a new tab
            console.error("Storage error, opening in tab:", err);
            chrome.tabs.create({url: createData.url}).then(() => {
                window.close();
            });
        });
    }

    async function init_ui() {
        try {
            // Get current tab info
            current_tab = await getActiveTab();
            
            // Update UI with domain info
            if (current_tab && current_tab.url) {
                try {
                    let hostname = (new URL(current_tab.url)).hostname;
                    let domain_element = document.getElementById("current_domain_display");
                    if (domain_element) {
                        domain_element.textContent = hostname;
                    }
                } catch (e) {
                    // Handle invalid URLs
                }
            }

            // Count cookies for current context
            const cookies = await chrome.cookies.getAll({});
            cookies_context_number = cookies.length;
            
            let counter_element = document.getElementById("cookies_counter");
            if (counter_element) {
                counter_element.textContent = cookies_context_number + " total cookies";
            }

            // Count cookies for current domain
            if (current_tab && current_tab.url) {
                try {
                    let hostname = (new URL(current_tab.url)).hostname;
                    const domain_cookies = await chrome.cookies.getAll({domain: hostname});
                    let domain_counter = document.getElementById("domain_cookies_counter");
                    if (domain_counter) {
                        domain_counter.textContent = domain_cookies.length + " cookies";
                    }
                } catch (e) {
                    // Handle invalid URLs
                }
            }
        } catch (error) {
            console.error('Error initializing UI:', error);
        }
    }

    /*********** Global variables ***********/
    var current_tab;
    var cookies_context_number = 0;

}));
