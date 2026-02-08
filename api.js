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

// Create browser alias if needed (Chrome uses 'chrome')
if (typeof browser === 'undefined') {
    var browser = chrome;
}

(function(self) {

if ( self.vAPI === undefined ) {
    self.vAPI = {};
}

var vAPI = self.vAPI;

// Detect browser type
vAPI.isChromium = true;
vAPI.isFirefox = false;
vAPI.browserName = 'Chromium';

// Detect specific browser
(function detectBrowser() {
    const ua = navigator.userAgent;
    if (ua.includes('Brave')) {
        vAPI.browserName = 'Brave';
    } else if (ua.includes('Edg/')) {
        vAPI.browserName = 'Edge';
    } else if (ua.includes('Chrome')) {
        vAPI.browserName = 'Chrome';
    }
})();

vAPI.onError = function(error) {
    // Function called when a save/remove function has failed by throwing an exception.
    console.log({"Error removing/saving cookie:": error});
}

vAPI.onSet = function(result) {
    if (result) {
        console.log("option set success");
    } else {
        console.log("option set failure");
    }
}

vAPI.getHostUrl = function(cookie) {
    // If the modified cookie has the flag isSecure, the host protocol must be https:// in order to
    // modify or delete it.
    var host_protocol = (cookie.secure) ? 'https://' : 'http://';
    // Handle leading dot for domain cookies
    let domain = cookie.domain;
    if (domain.startsWith('.')) {
        domain = domain.substring(1);
    }
    return host_protocol + domain + cookie.path;
}

vAPI.getHostUrl_from_UI = function() {
    // If the modified cookie has the flag isSecure, the host protocol must be https:// in order to
    // modify or delete it.
    var host_protocol = ($('#issecure').is(':checked')) ? 'https://' : 'http://';
    let domain = $('#domain').val();
    if (domain.startsWith('.')) {
        domain = domain.substring(1);
    }
    return host_protocol + domain + $('#path').val();
}

vAPI.parse_search_query = function(search_query) {
    /* Parse search queries like:
     * 'domain1.com domain2.com :value:"value1" :name:"name1" :name:"name2" :value:"value2"'
     * Set these 3 values in VAPI:
     *      vAPI.query_domain = "domain1.com";
     *      vAPI.query_names = ["name1", "name2];
     *      vAPI.query_values = ["value1", "value2"];
     */

    function extract_terms(patterns) {
        if (!patterns)
            return [];
        let re = /"(.*)"/;
        let terms = [];
        for (let pattern of patterns)
            terms.push(pattern.match(re)[1]);
        return terms.filter(n => n);
    }

    function get_domains(name_patterns, value_patterns) {
        if (name_patterns)
            for (let pattern of name_patterns)
                search_query = search_query.replace(pattern, '');

        if (value_patterns)
            for (let pattern of value_patterns)
                search_query = search_query.replace(pattern, '');

        let domains = search_query.split(' ').filter(n => n);
        return (!domains.length) ? [''] : domains;
    }

    let name_patterns = search_query.match(/:name:"([^"]|\\")*"/g);
    let names = extract_terms(name_patterns);

    let value_patterns = search_query.match(/:value:"([^"]|\\")*"/g);
    let values = extract_terms(value_patterns);

    let domains = get_domains(name_patterns, value_patterns);

    vAPI.query_domain = domains[0];
    vAPI.query_names = names;
    vAPI.query_values = values;
}

vAPI.filter_cookies = function(promise) {
    /* Promise to filter cookies on their names and values */

    if (!vAPI.query_names.length && !vAPI.query_values.length)
        return promise;

    return new Promise((resolve, reject) => {
        promise.then((cookies) => {
            let filtered_cookies = [];
            let name_found = false;
            let value_found = false;
            for (let cookie of cookies) {
                for (let name of vAPI.query_names)
                    if (cookie.name.indexOf(name) !== -1)
                        name_found = true;

                for (let value of vAPI.query_values)
                    if (cookie.value.indexOf(value) !== -1)
                        value_found = true;

                if ((value_found && name_found) ||
                    (value_found && !vAPI.query_names.length) ||
                    (name_found && !vAPI.query_values.length)
                ) {
                    filtered_cookies.push(cookie);
                }

                name_found = false;
                value_found = false;
            }
            resolve(filtered_cookies);
        })
        .catch(err => console.error(err));
    });
}

vAPI.get_all_cookies = function(storeIds) {
    // Return a Promise with all cookies in all stores

    return new Promise((resolve, reject) => {
        if ((storeIds === undefined) || (storeIds[0] === 'all'))
            storeIds = vAPI.storeIds;

        let promises = [];
        for (let storeId of storeIds) {
            promises.push(chrome.cookies.getAll({storeId: storeId}));
        }

        Promise.all(promises)
        .then((cookies_array) => {
            let cookies = Array.prototype.concat(...cookies_array);

            if (cookies.length > 0) {
                let filtered_cookies = [];
                if (vAPI.query_domain == "") {
                    filtered_cookies = cookies;
                } else {
                    for (let cookie of cookies) {
                        if (cookie.domain.indexOf(vAPI.query_domain) === -1)
                            continue;
                        filtered_cookies.push(cookie);
                    }
                }
                resolve(filtered_cookies);
            } else {
                resolve([]);
            }
        })
        .catch(err => {
            console.error(err);
            resolve([]);
        });
    });
}

vAPI.get_stores = function() {
    // Get cookie stores for Chromium
    // Chrome has simpler store model than Firefox
    // Default store (0) and incognito store (1) if allowed

    return new Promise((resolve, reject) => {
        chrome.cookies.getAllCookieStores().then((stores) => {
            let formattedStores = [];
            
            for (let store of stores) {
                let storeName, storeColor, storeIcon;
                
                // Determine store type
                if (store.id === '0' || store.id === 'default') {
                    storeName = vAPI.getMessage('container_default') || 'Default';
                    storeColor = '#555555';
                    storeIcon = 'icons/circle.svg';
                } else if (store.id === '1' || store.id.includes('incognito')) {
                    storeName = vAPI.getMessage('container_private') || 'Incognito';
                    storeColor = '#af51f5';
                    storeIcon = 'icons/private-browsing.svg';
                } else {
                    storeName = `Store ${store.id}`;
                    storeColor = '#555555';
                    storeIcon = 'icons/circle.svg';
                }
                
                formattedStores.push({
                    name: storeName,
                    icon: "circle",
                    iconUrl: storeIcon,
                    color: "black",
                    colorCode: storeColor,
                    cookieStoreId: store.id,
                    tabIds: store.tabIds
                });
            }

            // Store IDs for later use
            vAPI.storeIds = formattedStores.map(store => store.cookieStoreId);
            vAPI.storesAllowed = formattedStores;

            resolve(formattedStores);
        }).catch((error) => {
            console.error('Error getting cookie stores:', error);
            // Return default store on error
            let defaultStore = [{
                name: vAPI.getMessage('container_default') || 'Default',
                icon: "circle",
                iconUrl: "icons/circle.svg",
                color: "black",
                colorCode: "#555555",
                cookieStoreId: "0"
            }];
            vAPI.storeIds = ['0'];
            vAPI.storesAllowed = defaultStore;
            resolve(defaultStore);
        });
    });
}

vAPI.delete_cookies = function(promise) {
    // Delete all cookies in the promise

    return new Promise((resolve, reject) => {
        var protected_cookies;
        var number_of_given_cookies;

        chrome.storage.local.get({
            protected_cookies: {},
        })
        .then((items) => {
            protected_cookies = items.protected_cookies;
            return promise;
        })
        .then((cookies) => {
            let promises = [];
            number_of_given_cookies = cookies.length;

            for (let cookie of cookies) {
                // DO NOT delete protected cookies
                if (cookie.domain in protected_cookies
                    && protected_cookies[cookie.domain].indexOf(cookie.name) !== -1)
                    continue;

                let url = vAPI.getHostUrl(cookie);
                
                promises.push(chrome.cookies.remove({
                    url: url,
                    name: cookie.name,
                    storeId: cookie.storeId
                }));
            }
            return Promise.all(promises);
        })
        .then((cookies_array) => {
            for (let deleted_cookie of cookies_array) {
                if (deleted_cookie === null) {
                    console.log({"Not removed": deleted_cookie});
                }
            }
            resolve(number_of_given_cookies - (cookies_array ? cookies_array.length : 0));
        })
        .catch((error) => {
            vAPI.onError(error);
            reject(error);
        });
    });
}

vAPI.copy_cookies_to_store = function(promise, store_id) {
    // Copy a set of cookies to the store with the given store_id

    return new Promise((resolve, reject) => {
        promise.then((cookies) => {
            let promises = [];
            for (let cookie of cookies) {
                let params = {
                    url: vAPI.getHostUrl(cookie),
                    name: cookie.name,
                    value: cookie.value,
                    path: cookie.path,
                    httpOnly: cookie.httpOnly,
                    secure: cookie.secure,
                    storeId: store_id,
                };

                // Handle sameSite
                if (cookie.sameSite != null)
                    params['sameSite'] = cookie.sameSite;

                // Session cookie has no expiration date
                if (!cookie.session && cookie.expirationDate) {
                    if (cookie.expirationDate <= ((Date.now() / 1000|0) + 1))
                        continue;
                    params['expirationDate'] = cookie.expirationDate;
                }

                promises.push(chrome.cookies.set(params));
            }
            return vAPI.add_cookies(Promise.all(promises));
        })
        .then((ret) => {
            console.log("copy_cookies_to_store has ended");
            resolve();
        })
        .catch(vAPI.onError);
    });
}

vAPI.add_cookies = function(new_cookies_promises, protection_status) {
    // Add given cookies to the cookie store

    if (protection_status === undefined)
        protection_status = false;

    return new Promise((resolve, reject) => {
        new_cookies_promises.then((cookies_array) => {
            for (let added_cookie of cookies_array) {
                if (added_cookie === null) {
                    console.log({"Not added": added_cookie});
                }
            }

            if (protection_status)
                return vAPI.set_cookie_protection(cookies_array.filter(c => c !== null), true);

        }).then(() => {
            resolve();
        }).catch((error) => {
            vAPI.onError(error);
            reject(error);
        });
    });
}

vAPI.getCookiesFromSelectedDomain = function() {
    // Return a Promise with cookies that belong to the selected domain

    return new Promise((resolve, reject) => {
        var domain_obj = document.querySelector('#domain-list li.active');
        if (!domain_obj) {
            reject("No domain selected");
            return;
        }
        
        var click_event_data = $._data(domain_obj, "events").click[0].data;
        var domain = click_event_data.id;
        var storeIds = click_event_data.storeIds;
        var domains = [domain];

        var promises = [];
        for (let d of domains) {
            for (let storeId of storeIds) {
                promises.push(chrome.cookies.getAll({domain: d, storeId: storeId}));
            }
        }

        Promise.all(promises)
        .then((cookies_array) => {
            let cookies = Array.prototype.concat(...cookies_array);

            if (cookies.length > 0) {
                let filtered_cookies = [];
                let query_subdomains = $('#query-subdomains').is(':checked');
                
                if (query_subdomains) {
                    filtered_cookies = cookies;
                } else {
                    for (let cookie of cookies) {
                        if (domains.indexOf(cookie.domain) !== -1)
                            filtered_cookies.push(cookie);
                    }
                }
                resolve(filtered_cookies);
            } else {
                reject("SelectedDomain-NoCookies");
            }
        })
        .catch((error) => {
            console.error(error);
            reject(error);
        });
    });
}

vAPI.set_cookie_protection = function(cookies, protect_flag) {
    // Iterate on all cookies and add/remove protection

    return new Promise((resolve, reject) => {
        chrome.storage.local.get({
            protected_cookies: {},
        })
        .then((items) => {
            for (let cookie of cookies) {
                if (!cookie) continue;
                
                let domain = cookie.domain;
                if (!(domain in items.protected_cookies)) {
                    if (protect_flag)
                        items.protected_cookies[domain] = [];
                    else
                        continue;
                }

                let name = cookie.name;
                if (protect_flag && items.protected_cookies[domain].indexOf(name) === -1) {
                    items.protected_cookies[domain].push(name);
                    continue;
                }

                if ((!protect_flag) && (items.protected_cookies[domain].indexOf(name) !== -1)) {
                    items.protected_cookies[domain] = items.protected_cookies[domain].filter(present_name => {
                        return name != present_name;
                    });
                }
            }

            // Clean empty domains
            let cleaned_protected_cookies = {};
            for (let i in items.protected_cookies) {
                if (items.protected_cookies[i].length != 0) {
                    cleaned_protected_cookies[i] = items.protected_cookies[i];
                }
            }

            return chrome.storage.local.set({"protected_cookies": cleaned_protected_cookies});
        })
        .then(() => {
            resolve();
        })
        .catch((error) => {
            console.log({"Error during protection:": error, "Protection flag:": protect_flag});
            reject(error);
        });
    });
}

vAPI.get_and_patch_protected_cookies = function(storage_items) {
    // Wrapper used to patch the storage data key 'protected_cookies'
    if (!Array.isArray(storage_items.protected_cookies))
        return storage_items.protected_cookies;
    else {
        chrome.storage.local.set({"protected_cookies": {}});
        return {};
    }
}

vAPI.get_session_cookies = function(cookies) {
    // Return only session cookies from an array of cookies
    let session_cookies = [];
    for (let cookie of cookies) {
        if (cookie.session)
            session_cookies.push(cookie);
    }
    return session_cookies;
}

vAPI.ask_permission = function(permission_name) {
    // Chrome handles permissions differently - clipboardWrite is in manifest
    console.log("Permission requested:", permission_name);
    return Promise.resolve(true);
}

vAPI.remove_permission = function(permission_name) {
    console.log("Permission removal requested:", permission_name);
    return Promise.resolve(true);
}

// Helper function for i18n messages
vAPI.getMessage = function(messageName, substitutions) {
    try {
        return chrome.i18n.getMessage(messageName, substitutions) || messageName;
    } catch (e) {
        return messageName;
    }
}

/*********** Global variables ***********/

vAPI.default_stores = [
    {
        name: vAPI.getMessage('container_default') || 'Default',
        icon: "circle",
        iconUrl: "icons/circle.svg",
        color: "black",
        colorCode: "#555555",
        cookieStoreId: "0",
    }
];

vAPI.storesAllowed = [];
vAPI.storeIds = [];

vAPI.template_JSON = {
    name: 'JSON',
    template: '{\n\
\t"Host raw": "{HOST_RAW}",\n\
\t"Name raw": "{NAME_RAW}",\n\
\t"Path raw": "{PATH_RAW}",\n\
\t"Content raw": "{CONTENT_RAW}",\n\
\t"Expires": "{EXPIRES}",\n\
\t"Expires raw": "{EXPIRES_RAW}",\n\
\t"Send for": "{ISSECURE}",\n\
\t"Send for raw": "{ISSECURE_RAW}",\n\
\t"HTTP only raw": "{ISHTTPONLY_RAW}",\n\
\t"SameSite raw": "{SAMESITE_RAW}",\n\
\t"This domain only": "{ISDOMAIN}",\n\
\t"This domain only raw": "{ISDOMAIN_RAW}",\n\
\t"Store raw": "{STORE_RAW}"\n\
}',
    left_tag: '[',
    right_tag: ']',
    separator: ',\n',
};

vAPI.template_Netscape = {
    name: 'NETSCAPE',
    template: '{DOMAIN_RAW}\t{ISDOMAIN_RAW}\t{PATH_RAW}\t{ISSECURE_RAW}\t{EXPIRES_RAW}\t{NAME_RAW}\t{CONTENT_RAW}',
    left_tag: '# Netscape HTTP Cookie File\n# https://curl.haxx.se/docs/http-cookies.html\n# This is a generated file. Do not edit.\n\n',
    right_tag: '',
    separator: '\n',
};

// New JSON import-friendly template
vAPI.template_JSON_Simple = {
    name: 'JSON_SIMPLE',
    template: '{\n\
\t"domain": "{DOMAIN_RAW}",\n\
\t"name": "{NAME_RAW}",\n\
\t"value": "{CONTENT_RAW}",\n\
\t"path": "{PATH_RAW}",\n\
\t"expirationDate": {EXPIRES_RAW},\n\
\t"secure": {ISSECURE_RAW},\n\
\t"httpOnly": {ISHTTPONLY_RAW},\n\
\t"sameSite": "{SAMESITE_RAW}",\n\
\t"hostOnly": {ISDOMAIN_RAW},\n\
\t"storeId": "{STORE_RAW}"\n\
}',
    left_tag: '[',
    right_tag: ']',
    separator: ',\n',
};

vAPI.templates = {
    JSON: vAPI.template_JSON,
    NETSCAPE: vAPI.template_Netscape,
    JSON_SIMPLE: vAPI.template_JSON_Simple,
};

vAPI.date_format = "DD-MM-YYYY HH:mm:ss";

vAPI.optimal_window_width = 1095;
vAPI.optimal_window_height = 640;

vAPI.query_domain = "";
vAPI.query_names = [];
vAPI.query_values = [];

})(typeof window !== 'undefined' ? window : self);
