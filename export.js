/*
 *  Cookie Quick Manager: Export/Import functionality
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
    mycode(window.jQuery, window.vAPI, window, document);
}(function($, vAPI, window, document) {

    $(function () {

/*********** Events attached to UI elements ***********/
$("#modal_clipboard").on('shown.bs.modal', function () {
    $('#clipboard_textarea').select();
    try {
        navigator.clipboard.writeText($('#clipboard_textarea').val()).then();
    } catch (e) {
        console.log('Clipboard write failed:', e);
    }
});

$("#file_cookie_export").click(function() {
    export_content_to_file(get_concatenated_content(build_cookie_dump()));
});

$("#file_domain_export").click(function() {
    let promise = vAPI.filter_cookies(vAPI.getCookiesFromSelectedDomain());
    promise.then((cookies) => {
        export_content_to_file_wrapper(cookies);
    }, (error) => {
        console.log({"error:": "No domain selected"});
    });
});

$("#file_all_export").click(function() {
    let promise = vAPI.filter_cookies(vAPI.get_all_cookies([$('#search_store').val()]));
    promise.then((cookies) => {
        export_content_to_file_wrapper(cookies);
    });
});

$("#clipboard_cookie_export").click(function() {
    $('#clipboard_textarea').val(get_concatenated_content(build_cookie_dump()));
    $('#modal_clipboard h4.modal-title').text("Export 1 cookie");
});

$("#clipboard_domain_export").click(function() {
    let promise = vAPI.filter_cookies(vAPI.getCookiesFromSelectedDomain());
    display_json_in_clipboard_area(promise);
});

$("#clipboard_all_export").click(function() {
    let promise = vAPI.filter_cookies(vAPI.get_all_cookies([$('#search_store').val()]));
    display_json_in_clipboard_area(promise);
});

$("#import_file").click(function(event) {
    var file_elem = document.getElementById("file_elem");
    if (file_elem) {
        file_elem.click();
    }
    event.preventDefault();
});

$("#file_elem").change(function(event) {
    var file = event.target.files[0];
    if (!file)
        return;

    var reader = new FileReader();
    reader.onload = function(event) {
        handleUploadedFile(event.target.result, file.type, file.name);
    };
    reader.onerror = function (event) {
        console.error(event.target.error.name);
    };
    reader.readAsText(file);
    
    // Reset file input so same file can be selected again
    event.target.value = '';
});

chrome.storage.onChanged.addListener(function (changes, area) {
    if (area !== 'local') return;
    if (changes.template !== undefined)
        cookie_clipboard_template = vAPI.templates[changes.template.newValue];
});

/*********** Initializations ***********/
get_options();

});

/*********** Utils ***********/
function get_concatenated_content(templates) {
    return cookie_clipboard_template.left_tag +
        templates.join(cookie_clipboard_template.separator) +
        cookie_clipboard_template.right_tag;
}

function get_templates(cookies) {
    var templates = [];
    for (let cookie of cookies) {
        templates.push(build_domain_dump(cookie));
    }
    return templates;
}

function export_content_to_file_wrapper(cookies) {
    export_content_to_file(get_concatenated_content(get_templates(cookies)));
}

function secure_string(unescaped_string) {
    if (cookie_clipboard_template.name === 'JSON' || cookie_clipboard_template.name === 'JSON_SIMPLE')
        return unescaped_string.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t');
    else if (cookie_clipboard_template.name === 'NETSCAPE')
        return unescaped_string;
    return unescaped_string;
}

function display_json_in_clipboard_area(cookies_promise) {
    cookies_promise.then((cookies) => {
        var templates = get_templates(cookies);
        $('#clipboard_textarea').val(get_concatenated_content(templates));
        let title = `Export ${templates.length} cookie${templates.length !== 1 ? 's' : ''}`;
        $('#modal_clipboard h4.modal-title').text(title);
    }, (error) => {
        $('#clipboard_textarea').val('');
        $('#modal_clipboard h4.modal-title').text("Export 0 cookies");
    });
}

function build_cookie_dump() {
    let cookie = {
        domain: $('#domain').val(),
        name: $('#name').val(),
        path: $('#path').val(),
        value: $('#value').val(),
        session: $('#issession').is(':checked'),
        secure: $('#issecure').is(':checked'),
        httpOnly: $('#httponly').is(':checked'),
        sameSite: $('#samesite').val(),
        storeId: $('#store').val(),
    };

    cookie.expirationDate = (!cookie.session) ? $('#expiration_date').data("DateTimePicker").date().unix() : 0;
    cookie.hostOnly = ($('#domain').val()[0] === '.') ? false : true;

    let template_temp = build_domain_dump(cookie);
    return new Array(template_temp);
}

function build_domain_dump(cookie) {
    function get_timestamp(raw) {
        if (raw) {
            return (!cookie.session) ? cookie.expirationDate : 0;
        }
        return (!cookie.session) ? moment(new Date(cookie.expirationDate * 1000)).format(vAPI.date_format) : "At the end of the session";
    }

    function get_domain_status(raw) {
        if (raw) {
            return cookie.hostOnly;
        }
        return (cookie.hostOnly) ? "Valid for host only" : "Valid for subdomains";
    }

    function get_secure_status(raw) {
        if (raw) {
            return cookie.secure;
        }
        return (cookie.secure) ? "Encrypted connections only" : "Any type of connection";
    }

    var template_temp = cookie_clipboard_template.template;

    var params = {
        '{HOST_RAW}': vAPI.getHostUrl(cookie),
        '{DOMAIN_RAW}': cookie.domain,
        '{NAME_RAW}': secure_string(cookie.name),
        '{PATH_RAW}': cookie.path,
        '{CONTENT_RAW}': secure_string(cookie.value),
        '{EXPIRES}': get_timestamp(false),
        '{EXPIRES_RAW}': get_timestamp(true),
        '{ISSECURE}': get_secure_status(false),
        '{ISSECURE_RAW}': get_secure_status(true),
        '{ISHTTPONLY_RAW}': cookie.httpOnly,
        '{SAMESITE_RAW}': cookie.sameSite ? cookie.sameSite : "unspecified",
        '{ISDOMAIN}': get_domain_status(false),
        '{ISDOMAIN_RAW}': cookie.hostOnly,
        '{STORE_RAW}': cookie.storeId,
    };

    for (let key_pattern in params) {
        template_temp = template_temp.replace(key_pattern, function () {return params[key_pattern]});
    }
    return template_temp;
}

function export_content_to_file(content) {
    let cookie_filename;
    let cookie_filetype;
    
    if (cookie_clipboard_template.name === 'JSON' || cookie_clipboard_template.name === 'JSON_SIMPLE') {
        cookie_filename = 'cookies.json';
        cookie_filetype = 'application/json';
    } else {
        cookie_filename = 'cookies.txt';
        cookie_filetype = 'text/plain';
    }

    // Modern approach for downloading files
    const blob = new Blob([content], {type: cookie_filetype});
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = cookie_filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    
    setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }, 100);
}

function handleUploadedFile(content, mimetype, filename) {
    // Detect format based on MimeType and filename
    let cookies_promises;
    
    // Improved format detection
    const isJson = mimetype === "application/json" || 
                   filename.endsWith('.json') ||
                   content.trim().startsWith('[') || 
                   content.trim().startsWith('{');
    
    if (isJson) {
        cookies_promises = parseJSONFile(content);
    } else {
        cookies_promises = parseNETSCAPEFile(content);
    }

    cookies_promises.then((promises) => {
        add_cookies(promises);
    }, (error) => {
        set_info_text(`Error: ${error}`);
        $('#modal_info').modal('show');
    }).catch((error) => {
        console.error("Unexpected error:", error);
        set_info_text(`Unexpected error: ${error}`);
        $('#modal_info').modal('show');
    });
}

function parseNETSCAPEFile(content) {
    /* Parse Netscape file and return a list of cookies.set promises.
     * Format: domain, hostOnly, path, secure, expires, name, value (tab-separated)
     */
    return new Promise((resolve, reject) => {
        let lines = content.split(/\r\n|\n/);
        let promises = [];
        
        for (let i = 0; i < lines.length; i++) {
            let line = lines[i].trim();
            
            // Skip empty lines and comments
            if (!line || line.startsWith('#')) continue;
            
            let parts = line.split('\t');
            
            if (parts.length < 7) {
                console.error(`Error: Skip line ${i + 1} - insufficient columns`);
                continue;
            }

            let params = {
                url: '', // Will be set below
                name: parts[5],
                value: parts[6],
                path: parts[2],
                secure: (parts[3].toLowerCase() === "true"),
                httpOnly: false, // Netscape format doesn't include httpOnly
            };

            // Build URL from domain
            let domain = parts[0];
            let protocol = params.secure ? 'https://' : 'http://';
            let cleanDomain = domain.startsWith('.') ? domain.substring(1) : domain;
            params.url = protocol + cleanDomain + params.path;

            // Set domain for subdomain cookies
            if (parts[1].toLowerCase() !== "true") {
                params.domain = domain;
            }

            // Handle store selection
            let storeVal = $('#search_store').val();
            if (storeVal && storeVal !== "all") {
                params.storeId = storeVal;
            }

            // Handle expiration
            let expirationDate = parseInt(parts[4], 10);
            if (!isNaN(expirationDate) && expirationDate !== 0) {
                if (expirationDate <= (Date.now() / 1000 + 1)) {
                    // Skip expired cookies silently
                    continue;
                }
                params.expirationDate = expirationDate;
            }

            // Wrap in catch to prevent uncaught errors
            promises.push(chrome.cookies.set(params).catch(() => null));
        }
        
        resolve(promises);
    });
}

function parseJSONFile(content) {
    /* Parse JSON file and return a list of cookies.set promises.
     * Supports multiple JSON formats:
     * 1. Cookie Quick Manager format (with "Host raw", "Name raw", etc.)
     * 2. Chrome SQLite export format (with "host", "is_secure", "is_httponly", etc.)
     * 3. Standard format (with "domain", "name", "value", etc.)
     * 4. EditThisCookie format
     */
    return new Promise((resolve, reject) => {
        let json_content;
        
        try {
            json_content = JSON.parse(content);
        } catch (error) {
            console.error('JSON parse error:', error);
            reject(`Invalid JSON format: ${error.message}`);
            return;
        }

        // Normalize to array
        if (!Array.isArray(json_content)) {
            json_content = [json_content];
        }

        let promises = [];
        let skipped = 0;
        
        for (let cookie of json_content) {
            let params = {};
            
            try {
                // Format 1: Cookie Quick Manager format
                if (cookie["Host raw"] !== undefined) {
                    params = {
                        url: cookie["Host raw"],
                        name: cookie["Name raw"],
                        value: cookie["Content raw"] || '',
                        path: cookie["Path raw"],
                        httpOnly: cookie["HTTP only raw"] === true || cookie["HTTP only raw"] === 'true',
                        secure: cookie["Send for raw"] === true || cookie["Send for raw"] === 'true',
                    };
                    
                    if (cookie["SameSite raw"] && cookie["SameSite raw"] !== "no_restriction") {
                        params.sameSite = normalizeSameSite(cookie["SameSite raw"]);
                    }
                    
                    if (cookie["Store raw"]) {
                        params.storeId = cookie["Store raw"];
                    }
                    
                    if (cookie["Expires raw"] && cookie["Expires raw"] !== "0" && cookie["Expires raw"] !== 0) {
                        params.expirationDate = parseInt(cookie["Expires raw"], 10);
                    }
                }
                // Format 2: Chrome SQLite / Browser export format (host, is_secure, is_httponly, expires)
                else if (cookie.host !== undefined && cookie.name !== undefined) {
                    let domain = cookie.host || '';
                    let isSecure = cookie.is_secure === true || cookie.is_secure === 1;
                    let isHttpOnly = cookie.is_httponly === true || cookie.is_httponly === 1;
                    let protocol = isSecure ? 'https://' : 'http://';
                    let cleanDomain = domain.startsWith('.') ? domain.substring(1) : domain;
                    let path = cookie.path || '/';
                    let url = protocol + cleanDomain + path;
                    
                    params = {
                        url: url,
                        name: cookie.name,
                        value: cookie.value || '',
                        path: path,
                        httpOnly: isHttpOnly,
                        secure: isSecure,
                    };
                    
                    // Handle domain for subdomain cookies
                    if (domain.startsWith('.')) {
                        params.domain = domain;
                    }
                    
                    if (cookie.samesite !== undefined) {
                        params.sameSite = normalizeSameSite(String(cookie.samesite));
                    }
                    
                    // Handle Chrome timestamp format (microseconds since Jan 1, 1601)
                    if (cookie.expires && cookie.expires !== 0) {
                        let expiration = cookie.expires;
                        // Chrome timestamps are in microseconds since 1601-01-01
                        // Check if it's a Chrome timestamp (very large number > 13000000000000000)
                        if (expiration > 13000000000000000) {
                            // Convert Chrome timestamp to Unix timestamp
                            // Chrome timestamp = (Unix timestamp + 11644473600) * 1000000
                            expiration = Math.floor(expiration / 1000000) - 11644473600;
                        } else if (expiration > 9999999999) {
                            // Milliseconds timestamp
                            expiration = Math.floor(expiration / 1000);
                        }
                        
                        if (!isNaN(expiration) && expiration > (Date.now() / 1000 + 1)) {
                            params.expirationDate = expiration;
                        }
                    }
                }
                // Format 3: Standard format (domain, name, value, etc.)
                else if (cookie.name !== undefined && (cookie.domain !== undefined || cookie.url !== undefined)) {
                    let domain = cookie.domain || '';
                    let url = cookie.url;
                    
                    if (!url) {
                        let protocol = cookie.secure ? 'https://' : 'http://';
                        let cleanDomain = domain.startsWith('.') ? domain.substring(1) : domain;
                        url = protocol + cleanDomain + (cookie.path || '/');
                    }
                    
                    params = {
                        url: url,
                        name: cookie.name,
                        value: cookie.value || '',
                        path: cookie.path || '/',
                        httpOnly: cookie.httpOnly === true || cookie.httpOnly === 'true',
                        secure: cookie.secure === true || cookie.secure === 'true',
                    };
                    
                    // Handle domain for subdomain cookies
                    if (domain.startsWith('.') || cookie.hostOnly === false) {
                        params.domain = domain;
                    }
                    
                    if (cookie.sameSite) {
                        params.sameSite = normalizeSameSite(cookie.sameSite);
                    }
                    
                    if (cookie.storeId) {
                        params.storeId = cookie.storeId;
                    }
                    
                    // Handle expiration - support various field names
                    let expiration = cookie.expirationDate || cookie.expires || cookie.expiry;
                    if (expiration && expiration !== 0) {
                        if (typeof expiration === 'string') {
                            expiration = parseInt(expiration, 10);
                        }
                        if (expiration > 9999999999) {
                            expiration = Math.floor(expiration / 1000);
                        }
                        if (!isNaN(expiration) && expiration > (Date.now() / 1000 + 1)) {
                            params.expirationDate = expiration;
                        }
                    }
                }
                else {
                    // Unknown format - skip silently
                    skipped++;
                    continue;
                }

                // Override store if selected in UI
                let storeVal = $('#search_store').val();
                if (storeVal && storeVal !== "all") {
                    params.storeId = storeVal;
                }

                // Skip cookies with missing required fields
                if (!params.url || !params.name) {
                    skipped++;
                    continue;
                }

                // Wrap in a catch to prevent uncaught errors
                let cookiePromise = chrome.cookies.set(params).catch(err => {
                    // Silently fail - will be counted in add_cookies
                    return null;
                });
                promises.push(cookiePromise);
            } catch (err) {
                skipped++;
            }
        }
        
        resolve(promises);
    });
}

function normalizeSameSite(value) {
    // Normalize sameSite values to Chrome's expected format
    if (!value) return 'unspecified';
    
    const normalized = value.toLowerCase();
    
    if (normalized === 'strict') return 'strict';
    if (normalized === 'lax') return 'lax';
    if (normalized === 'none' || normalized === 'no_restriction') return 'no_restriction';
    
    return 'unspecified';
}

function add_cookies(promises) {
    let cookies_number = promises.length;
    let successCount = 0;
    let failCount = 0;

    // Use Promise.allSettled to handle individual failures without stopping
    Promise.allSettled(promises)
    .then((results) => {
        results.forEach((result) => {
            if (result.status === 'fulfilled' && result.value) {
                successCount++;
            } else {
                failCount++;
            }
        });
        
        let message = `Successfully imported ${successCount} cookie${successCount !== 1 ? 's' : ''}`;
        if (failCount > 0) {
            message += `<br><small class="text-muted">${failCount} cookies failed (expired, invalid, or rejected by browser)</small>`;
        }
        set_info_text(message);
        $("#actualize_button").click();
        $('#modal_info').modal('show');
    })
    .catch((error) => {
        console.error({AddError: error});
        set_info_text(`Error importing cookies: ${error}`);
        $("#actualize_button").click();
        $('#modal_info').modal('show');
    });
}

function set_info_text(content) {
    $('#info_text').html(content);
}

function get_options() {
    chrome.storage.local.get({
        template: 'JSON',
    })
    .then((items) => {
        cookie_clipboard_template = vAPI.templates[items.template];
    });
}

var cookie_clipboard_template;

window.display_json_in_clipboard_area = display_json_in_clipboard_area;
window.export_content_to_file_wrapper = export_content_to_file_wrapper;

}));
