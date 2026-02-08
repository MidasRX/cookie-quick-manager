/*
 *  Cookie Quick Manager: Main UI functionality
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
    // Check if dependencies are loaded
    if (!window.jQuery) {
        console.error('Cookie Quick Manager: jQuery not loaded!');
        return;
    }
    if (!window.vAPI) {
        console.error('Cookie Quick Manager: vAPI not loaded!');
        return;
    }
    console.log('Cookie Quick Manager: Starting initialization...');
    mycode(window.jQuery, window.vAPI, window, document);
}(function($, vAPI, window, document) {

    $(function () {
        console.log('Cookie Quick Manager: DOM ready, setting up UI...');
        try {

/*********** Events attached to UI elements ***********/
// Search box
$('#search_domain').on('input', actualizeDomains);
$('#search_domain').keypress(function(e) {
    if(e.which === 13) actualizeDomains();
});
$('#search_domain_submit').click(actualizeDomains);

// Filter buttons
$('#add_filter_name').click(function() {
    query_filter_callback(':name:');
});
$('#add_filter_values').click(function() {
    query_filter_callback(':value:');
});

$('#query-subdomains').click(actualizeDomains);

$("#actualize_button").click(function() {
    $('#domain-list').empty();
    $('#cookie-list').empty();
    reset_cookie_details();
    get_stores();
});

$("#auto_actualize_checkbox").click(function() {
    let auto_actualize_status;
    if (chrome.cookies.onChanged.hasListener(cookies_onChangedListener)) {
        chrome.cookies.onChanged.removeListener(cookies_onChangedListener);
        auto_actualize_status = false;
    } else {
        chrome.cookies.onChanged.addListener(cookies_onChangedListener);
        auto_actualize_status = true;
    }
    chrome.storage.local.set({auto_actualize_checkbox: auto_actualize_status});
});

$("#save_button").click(function() {
    var params = {
        url: vAPI.getHostUrl_from_UI(),
        name: $('#name').val(),
        value: $('#value').val(),
        path: $('#path').val(),
        httpOnly: $('#httponly').is(':checked'),
        secure: $('#issecure').is(':checked'),
        storeId: $('#store').val(),
    };

    let $samesite_val = $('#samesite').val();
    if ($samesite_val != null) {
        params['sameSite'] = $samesite_val;
    }

    // Set expiration date if not session cookie
    if (!$('#issession').is(':checked')) {
        var unix_timestamp = $('#expiration_date').data("DateTimePicker").date().unix();
        params['expirationDate'] = unix_timestamp;
        if (unix_timestamp <= (Date.now()/1000)) {
            $("#save_button span").addClass("button-error");
            return;
        }
    }

    chrome.cookies.set(params)
    .then((cookie) => {
        console.log({"Cookie saved: ": cookie});
        if (cookie === null) {
            $("#save_button span").addClass("button-error");
        } else {
            last_selected_cookie_index = $('#cookie-list').find('li.active').index();
            $("#save_button span").removeClass("button-error");
            disable_cookie_details();
            reset_cookie_details();
            $('#domain-list').find('li.active').trigger('click', true);
        }
    })
    .catch(err => {
        console.error(err);
        $("#save_button span").addClass("button-error");
    });
});

$("#edit_button").click(function() {
    if ($(this).hasClass("down")) {
        disable_cookie_details();
    } else {
        enable_cookie_details();
    }
    $(this).toggleClass("down");
});

$("#delete_button").click(function() {
    delete_current_cookie();
});

$("#protect_button").click(function() {
    let domain = $("#domain").val();
    let name = $('#name').val();
    if (name === '') return;

    if (!(domain in protected_cookies))
        protected_cookies[domain] = [];

    if (protected_cookies[domain].indexOf(name) === -1) {
        protected_cookies[domain].push(name);
        set_protect_lock_icon(true);
    } else {
        protected_cookies[domain] = protected_cookies[domain].filter(item => ![name].includes(item));
        set_protect_lock_icon(false);
    }

    chrome.storage.local.set({"protected_cookies": protected_cookies})
    .then(() => {
        $('#domain-list').find('li.active').click();
    })
    .catch(err => console.error(err));
});

$("#delete_all_button").click(callback_delete_cookies);

$("#ask_total_deletion_button").click(function() {
    display_deletion_alert ? $('#modal_alert').modal("show") : callback_delete_cookies("#ask_total_deletion_button span");
});

$("#toggle_b64").click(function() {
    var $value = $("#value");

    function b64EncodeUnicode(str) {
        return btoa(encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, function(match, p1) {
            return String.fromCharCode(parseInt(p1, 16));
        }));
    }

    function b64DecodeUnicode(str) {
        return decodeURIComponent(Array.prototype.map.call(atob(str), function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
    }

    try {
        if ($(this).hasClass("down")) {
            $value.val(b64EncodeUnicode($value.val()));
        } else {
            $value.val(b64DecodeUnicode($value.val()));
        }
        $(this).toggleClass("down");
    } catch (e) {
        console.log('Base64 conversion error:', e);
    }
});

$("#toggle_url").click(function() {
    var $value = $("#value");
    try {
        if ($(this).hasClass("down")) {
            $value.val(encodeURIComponent($value.val()));
        } else {
            $value.val(decodeURIComponent($value.val()));
        }
        $(this).toggleClass("down");
    } catch (e) {
        console.log('URL encoding error:', e);
    }
});

$(document).keydown(function(event){
    let key = event.which;

    if ((key === 46) || (event.metaKey && (key === 8))) {
        delete_current_cookie();
        return;
    }

    if (event.metaKey || event.ctrlKey) {
        if (key === 70) {
            $('#search_domain').select();
        } else if (key === 79) {
            $("#import_file").click();
        } else if (key === 83) {
            $("#file_all_export").click();
        } else if (key === 68) {
            $("#ask_total_deletion_button").click();
        } else {
            return;
        }
        event.preventDefault();
    }

    if (key !== 40 && key !== 38) {
        if (!$('#domain-list').is(':focus') && !$('#cookie-list').is(':focus'))
            return;
    }

    let $listItems = $current_selected_list.find('li');
    let $selected = $listItems.filter('.active');
    let $current;
    $listItems.removeClass('selected');

    if (key === 40) {
        if (!$selected.length || $selected.is(':last-child')) {
            $current = $listItems.eq(0);
        } else {
            $current = $selected.next();
        }
    } else if (key === 38) {
        if (!$selected.length || $selected.is(':first-child')) {
            $current = $listItems.last();
        } else {
            $current = $selected.prev();
        }
    }

    if ($current === undefined) return;
    adjust_scrollbar($current);
    $current.click();
    event.preventDefault();
});

$('input[type=checkbox][name=issession]').change(function() {
    if(!$(this).is(':checked')) {
        $('#expiration_date').closest('.form-group').show();
    } else {
        $('#expiration_date').closest('.form-group').hide();
    }
});

$('#search_store').change(function() {
    actualizeDomains();
});

$('#expiration_date').on("dp.change", function(event) {
    if (isExpired(event.date.unix())) {
        $('#expiration_date input').addClass("cookie-expired");
    } else {
        $('#expiration_date input').removeClass("cookie-expired");
    }
    if (event.oldDate) {
        set_save_button_highlight();
    }
});

$('#cookie-details input[type=text], #value').keydown(function() {
    if(!$(this).prop('readonly')) {
        set_save_button_highlight();
    }
});

$('#cookie-details input[type=checkbox], #store, #samesite').change(function() {
    set_save_button_highlight();
});

$('#button_optimal_size').click(function() {
    chrome.windows.getCurrent().then((currentWindow) => {
        chrome.windows.update(currentWindow.id, {
            width: vAPI.optimal_window_width,
            height: vAPI.optimal_window_height,
        });
    });
});

$("#protect_all_button").click(function() {
    set_cookie_protection(
        vAPI.get_all_cookies([$('#search_store').val()]),
        true,
        $('#domain-list').find('li.active')
    );
});

$("#unprotect_all_button").click(function() {
    set_cookie_protection(
        vAPI.get_all_cookies([$('#search_store').val()]),
        false,
        $('#domain-list').find('li.active')
    );
});

$("#protect_session_button").click(function() {
    set_cookie_protection(
        vAPI.get_all_cookies([$('#search_store').val()]),
        true,
        $('#domain-list').find('li.active'),
        true
    );
});

$("#unprotect_session_button").click(function() {
    set_cookie_protection(
        vAPI.get_all_cookies([$('#search_store').val()]),
        false,
        $('#domain-list').find('li.active'),
        true
    );
});

$('#button_options_page').click(function() {
    chrome.runtime.openOptionsPage();
});

window.onresize = function(event) {
    if (addon_window_type !== 'window') return;

    let addonSize = {
        width: window.innerWidth,
        height: window.innerHeight
    };
    chrome.storage.local.set({addonSize});
};

chrome.storage.onChanged.addListener(function (changes, area) {
    if (area !== 'local') return;

    if (changes['protected_cookies'] !== undefined)
        protected_cookies = changes.protected_cookies.newValue;

    if (changes['skin'] !== undefined)
        update_skin(changes.skin.newValue);

    if (changes['display_deletion_alert'] !== undefined)
        display_deletion_alert = changes.display_deletion_alert.newValue;
});

$('#domain-list').focus(function() {
    $current_selected_list = $(this);
});

$('#cookie-list').focus(function() {
    $current_selected_list = $(this);
});

// Context menu for domain list
$('#domain-list').contextMenu({
    selector: 'li',
    zIndex: 10,
    events: {
        show: function(options) {
            $(this).click();
            return true;
        }
    },
    build: function($trigger, e) {
        return {
            callback: function(key, options) {
                let promise = vAPI.filter_cookies(vAPI.getCookiesFromSelectedDomain());
                vAPI.copy_cookies_to_store(promise, options).then(() => {
                    $(this).trigger('click', true);
                });
            },
            items: {
                "copy": {
                    name: "Copy to Clipboard",
                    icon: "copy",
                    callback: function() {
                        let promise = vAPI.filter_cookies(vAPI.getCookiesFromSelectedDomain());
                        window.display_json_in_clipboard_area(promise);
                        $('#modal_clipboard').modal("show");
                    }
                },
                "save": {
                    name: "Export to File",
                    icon: "save",
                    callback: function() {
                        let promise = vAPI.filter_cookies(vAPI.getCookiesFromSelectedDomain());
                        promise.then((cookies) => {
                            window.export_content_to_file_wrapper(cookies);
                        });
                    }
                },
                "protect": {
                    name: "Protect All Cookies",
                    icon: "lock",
                    callback: function() {
                        set_cookie_protection(vAPI.getCookiesFromSelectedDomain(), true, $(this));
                    }
                },
                "unprotect": {
                    name: "Unprotect All Cookies",
                    icon: "unlock",
                    callback: function() {
                        set_cookie_protection(vAPI.getCookiesFromSelectedDomain(), false, $(this));
                    }
                },
                "delete": {
                    name: "Delete All Cookies",
                    icon: "trash",
                    callback: function() {
                        delete_cookies(vAPI.filter_cookies(vAPI.getCookiesFromSelectedDomain()), "#delete_domain_button span");
                    }
                },
                "contexts_selector": context_menu_elements,
                "sep1": "---------",
                "quit": {name: "Close", icon: "quit"}
            }
        };
    }
});

/*********** Initializations ***********/

// Init datetimepicker
$('#expiration_date').datetimepicker({
    format: vAPI.date_format,
    defaultDate: moment(new Date(), vAPI.date_format),
    useCurrent: false,
    showClear: true
});

// Enable popovers & tooltips
$('[data-toggle="popover"]').popover();
$('[data-toggle="tooltip"]').tooltip();
$('[my-data-toogle="dropdown_and_tooltip"]').each(function() {
    $(this).tooltip({
        placement: "top",
        trigger: "hover",
        title: $(this).attr("tooltip-title")
    });
});

// Workaround for window display
chromium_workaround_for_window();

// Set default domain
setDefaultDomain();

// Load options
get_options();

// Fill domains list
get_stores();

// Focus on domain list
$current_selected_list.focus();

console.log('Cookie Quick Manager: Initialization complete!');
        } catch (error) {
            console.error('Cookie Quick Manager: Initialization error:', error);
        }
});

/*********** Utils ***********/
function chromium_workaround_for_window() {
    let current_addon_url = new URL(window.location.href);
    addon_window_type = current_addon_url.searchParams.get('type');
    if (addon_window_type !== 'window') {
        $('#button_optimal_size').toggle();
        return;
    }
    chrome.windows.getCurrent().then((currentWindow) => {
        chrome.windows.update(currentWindow.id, {
            width: currentWindow.width,
            height: currentWindow.height + 2,
        });
    });
}

function query_filter_callback(filter_token) {
    let filter_value = $('#search_filter').val();
    if (filter_value === '') return;
    $('#search_domain').get(0).value += filter_token + '"' + filter_value + '" ';
    $('#search_filter').val('');
    actualizeDomains();
}

function adjust_scrollbar($current) {
    let scrollpos = $current_selected_list.scrollTop();
    let max_scrollpos = $current_selected_list.prop('scrollHeight') - $current_selected_list.prop('clientHeight');
    let new_scrollpos;

    if ($current.position().top + $current.height() >= $current_selected_list.height()) {
        if (scrollpos === 0 && $current.position().top > $current_selected_list.height()) {
            new_scrollpos = max_scrollpos;
        } else {
            new_scrollpos = scrollpos + $current.height() + 7;
        }
    } else if ($current.position().top - $current.height() - 7 <= 0) {
        if ($current.position().top + 7 <= 0 && scrollpos === max_scrollpos) {
            new_scrollpos = 0;
        } else {
            new_scrollpos = scrollpos - ($current.height() + 7);
        }
    }
    $current_selected_list.scrollTop(new_scrollpos);
}

function uniqueDomains(cookies) {
    var domains = {};
    for (let cookie of cookies) {
        if (cookie.domain in domains) {
            domains[cookie.domain]['number']++;
            if (domains[cookie.domain]['storeIds'].indexOf(cookie.storeId) === -1) {
                domains[cookie.domain]['storeIds'].push(cookie.storeId);
            }
        } else {
            domains[cookie.domain] = {'number': 1};
            domains[cookie.domain]['storeIds'] = [cookie.storeId];
        }
    }
    return domains;
}

function filter_master_domains(domains) {
    let unique_domains = Object.keys(domains);
    let non_master_domains = [];
    
    unique_domains.forEach(function(domain) {
        unique_domains.forEach(function(other_domain) {
            if (domain === other_domain || other_domain === "") return;
            if (domain.indexOf(other_domain) !== -1) {
                non_master_domains.push(domain);
                domains[other_domain].number += domains[domain].number;
            }
        });
    });

    unique_domains = unique_domains.filter(function(el) {
        return !non_master_domains.includes(el);
    });

    let full_master_domains = {};
    for (let domain of unique_domains) {
        full_master_domains[domain] = domains[domain];
    }
    return full_master_domains;
}

function showStores(stores) {
    function update_select_form(element_id) {
        let $obj = $(element_id);
        $obj.html('');

        let storeList = stores;
        if (element_id === '#search_store') {
            storeList = [{
                name: "All Stores",
                icon: "circle",
                iconUrl: "",
                color: "black",
                colorCode: "#555555",
                cookieStoreId: "all",
            }].concat(stores);
        }

        for (let store of storeList) {
            let $elem = $('<span/>', {
                css: {
                    'background-color': store.colorCode,
                    'mask': 'url(' + store.iconUrl + ') no-repeat 50% 50%',
                    'mask-size': 'cover',
                },
            });
            $elem.addClass("glyphicon glyphicon-store");
            $obj.append($('<option/>', {
                value: store.cookieStoreId,
                html: $elem,
            }).append(store.name));
        }
    }

    function build_context_menu() {
        let elements = {};
        $.each(stores, function(index, store) {
            if (store.cookieStoreId === 'all') return;
            elements[store.cookieStoreId] = {
                name: store.name,
            };
        });

        context_menu_elements = {
            name: "Copy to Store",
            items: elements,
            icon: "duplicate",
        };
    }

    update_select_form('#store');
    update_select_form('#search_store');
    build_context_menu();
}

function get_stores() {
    vAPI.get_stores().then((stores) => {
        for (let store of stores) {
            storesData[store.cookieStoreId] = {
                iconUrl: store.iconUrl,
                colorCode: store.colorCode,
                name: store.name,
            };
        }
        showStores(stores);
        showDomains(vAPI.storeIds);
    });
}

function delete_cookies(promise, delete_button_selector) {
    let deletion_promise = vAPI.delete_cookies(promise);
    deletion_promise.then((number_of_remaining_cookies) => {
        $(delete_button_selector).removeClass("button-error");
        disable_cookie_details();

        if (delete_button_selector === "#ask_total_deletion_button span") {
            actualizeDomains();
        } else {
            if (number_of_remaining_cookies !== 0) {
                $('#domain-list').find('li.active').trigger('click', true);
                return;
            }
            if (!select_ideal_remaining_element($('#domain-list').find('li.active'))) {
                actualizeDomains();
            }
        }
    }).catch((error) => {
        console.log({RemovedError: error});
        $(delete_button_selector).addClass("button-error");
        disable_cookie_details();
        if (delete_button_selector === "#ask_total_deletion_button span") {
            actualizeDomains();
        } else {
            reset_cookie_details();
            $('#domain-list').find('li.active').trigger('click', true);
        }
    });
}

function callback_delete_cookies(delete_button_selector) {
    let promise = vAPI.get_all_cookies([$('#search_store').val()]);
    delete_cookies(promise, delete_button_selector);
}

function no_cookie_alert($list) {
    $list.empty();
    let domNode = $list[0];
    let p = document.createElement("p");
    let content = document.createTextNode("No cookies found.");
    p.appendChild(content);
    domNode.appendChild(p);
    $current_selected_list = $('#domain-list');
}

function get_options() {
    chrome.storage.local.get({
        protected_cookies: {},
        skin: 'default',
        display_deletion_alert: true,
        auto_actualize_checkbox: false,
    })
    .then((items) => {
        if (items.auto_actualize_checkbox) {
            $("#auto_actualize_checkbox").click();
        }
        protected_cookies = vAPI.get_and_patch_protected_cookies(items);
        if (items.skin !== 'default') {
            update_skin(items.skin);
        }
        display_deletion_alert = items.display_deletion_alert;
    });
}

function disable_cookie_details() {
    $("#domain").prop("readonly", true);
    $("#name").prop("readonly", true);
    $("#path").prop("readonly", true);
}

function enable_cookie_details() {
    $("#domain").prop("readonly", false);
    $("#name").prop("readonly", false);
    $("#path").prop("readonly", false);
}

function onError(error) {
    console.log({"Error removing/saving cookie:": error});
}

function reset_cookie_details() {
    $("#cookie-details input[type=text]").each(function() {
        $(this).val("");
    });
    $("#value").val("");
    $("#issession").prop("checked", true);
    $('#expiration_date').closest('.form-group').hide();
    $("#edit_button").removeClass("down");
    remove_save_button_highlight();
}

function remove_save_button_highlight() {
    let $save_button = $("#save_button");
    $save_button.removeClass("save-needed");
    $save_button.tooltip("hide");
}

function set_save_button_highlight() {
    let $save_button = $("#save_button");
    if (!$save_button.is('[aria-describedby]')) {
        $save_button.tooltip("show");
        $save_button.addClass("save-needed");
    }
}

function actualizeDomains() {
    reset_cookie_details();
    showDomains(vAPI.storeIds);
}

function isExpired(expirationDate) {
    let current_date = new Date();
    return (current_date / 1000 > expirationDate);
}

function set_cookie_protection(cookies_promise, protect_flag, clickable_element, session_cookies) {
    let promise = vAPI.filter_cookies(cookies_promise);
    promise.then((cookies) => {
        if (session_cookies) {
            cookies = vAPI.get_session_cookies(cookies);
        }
        return vAPI.set_cookie_protection(cookies, protect_flag);
    })
    .then(() => {
        clickable_element.click();
    })
    .catch(err => console.error(err));
}

function setDefaultDomain() {
    let current_addon_url = new URL(window.location.href);
    let parent_url = decodeURIComponent(current_addon_url.searchParams.get("parent_url") || "");
    if (parent_url === "" || parent_url === "null") return;

    try {
        var splitted_domain = (new URL(parent_url)).hostname.replace(/^www\./, '').split('.');
        while (splitted_domain.length > 3) {
            splitted_domain.shift();
        }
        if (splitted_domain.length === 3 && splitted_domain[1].length > 2 && splitted_domain[2].length > 2) {
            splitted_domain.shift();
        }
        var parent_domain = splitted_domain.join('.');
        $('#search_domain').val(parent_domain);
    } catch (e) {
        console.log('Error parsing parent URL:', e);
    }
}

function showDomains(storeIds) {
    vAPI.parse_search_query($('#search_domain').val());

    let searched_store = $('#search_store').val();
    let $domainList = $('#domain-list');
    let fragment = document.createDocumentFragment();
    let domains_displayed_count = 0;

    function finally_callback() {
        let column_title = document.querySelector('#list_and_details h2');
        if (column_title.childNodes.length === 2) {
            column_title.childNodes[1].textContent = " (" + domains_displayed_count + ")";
        } else {
            column_title.appendChild(document.createTextNode(" (" + domains_displayed_count + ")"));
        }
    }

    if (searched_store !== 'all') {
        storeIds = [searched_store];
    }

    vAPI.filter_cookies(vAPI.get_all_cookies(storeIds)).then((cookies) => {
        var domains = uniqueDomains(cookies);
        if ($('#query-subdomains').is(':checked')) {
            domains = filter_master_domains(domains);
        }

        var domains_names = Object.keys(domains);
        domains_names.sort();

        domains_names.forEach(function(domain_name) {
            domains_displayed_count++;

            let li = document.createElement("li");
            li.className = "list-group-item";
            let badge_content = document.createTextNode(domains[domain_name].number);
            let text_content = document.createTextNode(domain_name);
            let badge = document.createElement("span");
            badge.className = "badge";
            badge.appendChild(badge_content);
            li.appendChild(text_content);
            li.appendChild(badge);

            for (let storeId of domains[domain_name].storeIds) {
                if (storeId === '0' || storeId === 'default') continue;
                let store = storesData[storeId];
                if (store) {
                    li.appendChild(get_store_badge_element(store.colorCode, store.iconUrl, store.name));
                }
            }

            fragment.appendChild(li);
            $(li).bind('click', {id: domain_name, storeIds: storeIds}, showCookiesList);
        });

        $domainList.empty();
        $domainList.append(fragment);

        if (domains_displayed_count === 0) {
            return Promise.reject("No domain to display");
        }

        $("#domain-list li").first().click();
        finally_callback();
    })
    .catch((error) => {
        console.log({"Error showDomains": error});
        let $cookieList = $('#cookie-list');
        no_cookie_alert($domainList);
        no_cookie_alert($cookieList);
        finally_callback();
    });
}

function showCookiesList(event, refresh_domain_badges) {
    let $that = $(this);
    $that.parent().find('li').removeClass('active');
    $that.addClass('active');

    function no_more_cookies_in_selected_domain() {
        $that.parent().find('li.active').remove();
        if ($that.parent().find('li').length === 0) {
            actualizeDomains();
        } else {
            let $cookieList = $('#cookie-list');
            no_cookie_alert($cookieList);
        }
    }

    let promise = vAPI.filter_cookies(vAPI.getCookiesFromSelectedDomain());
    promise.then((cookies) => {
        let $cookieList = $('#cookie-list');
        let fragment = document.createDocumentFragment();
        $cookieList.empty();

        if (cookies.length > 0) {
            for (let cookie of cookies) {
                let li = document.createElement("li");
                li.className = "list-group-item";

                if (isExpired(cookie.expirationDate)) {
                    li.className += " cookie-expired";
                }

                let content = document.createDocumentFragment();
                let cookie_name_node = document.createElement('b');
                cookie_name_node.append(cookie.name);
                content.append(cookie_name_node);
                content.append(":" + cookie.value);

                if (cookie.storeId !== '0' && cookie.storeId !== 'default') {
                    let store = storesData[cookie.storeId];
                    if (store) {
                        li.appendChild(get_store_badge_element(store.colorCode, store.iconUrl, store.name, 'cookie-badge'));
                    }
                }

                li.appendChild(content);

                if (cookie.domain in protected_cookies && protected_cookies[cookie.domain].indexOf(cookie.name) !== -1) {
                    let lock_badge = document.createElement("span");
                    lock_badge.className = "lock-badge glyphicon glyphicon-lock";
                    li.appendChild(lock_badge);
                }

                fragment.appendChild(li);

                $(li).data("cookie", cookie);
                $(li).bind('click', display_cookie_details);
            }
            $cookieList.append(fragment);

            if (refresh_domain_badges === true) {
                update_selected_domain_badges();
            }

            if (last_selected_cookie_index === undefined) {
                $("#cookie-list li").first().click();
            } else {
                $('#cookie-list').find('li').eq(last_selected_cookie_index).trigger('click', true);
            }
        } else {
            no_more_cookies_in_selected_domain();
        }
        last_selected_cookie_index = undefined;
    }).catch((error) => {
        console.log({"Error showCookiesList": error});
        no_more_cookies_in_selected_domain();
        last_selected_cookie_index = undefined;
    });
}

function display_cookie_details(event) {
    let $that = $(this);
    $that.parent().find('li').removeClass('active');
    $that.addClass('active');

    var cookie = $that.data("cookie");
    console.log(cookie);

    $("#toggle_url").removeClass("down");
    $("#toggle_b64").removeClass("down");
    remove_save_button_highlight();

    $('#domain').val(cookie.domain);
    $('#name').val(cookie.name);
    $('#value').val(cookie.value);
    $('#path').val(cookie.path);
    $('#store').val(cookie.storeId);

    $('#httponly').prop("checked", cookie.httpOnly);
    $('#issecure').prop("checked", cookie.secure);
    $('#issession').prop("checked", cookie.session);

    let $samesite = $('#samesite');
    $samesite.val(cookie.sameSite);
    if (cookie.sameSite == null) {
        $samesite.closest('.form-group').hide();
    } else {
        $samesite.closest('.form-group').show();
    }

    if (!cookie.session) {
        var $expiration_date = $('#expiration_date');
        $expiration_date.closest('.form-group').show();
        $expiration_date.data("DateTimePicker").date(moment.unix(cookie.expirationDate).format(vAPI.date_format));
    } else {
        var $expiration_date = $('#expiration_date');
        $expiration_date.closest('.form-group').hide();
        $expiration_date.data("DateTimePicker").date(moment(new Date()).add(1, 'days').format(vAPI.date_format));
    }
    remove_save_button_highlight();

    if (protected_cookies[cookie.domain] === undefined || protected_cookies[cookie.domain].indexOf(cookie.name) === -1) {
        set_protect_lock_icon(false);
    } else {
        set_protect_lock_icon(true);
    }
}

function set_protect_lock_icon(status) {
    let button_icon = $("#protect_button span");
    if (status === true) {
        button_icon.removeClass("glyphicon-unlock");
        button_icon.addClass("glyphicon-lock");
    } else {
        button_icon.removeClass("glyphicon-lock");
        button_icon.addClass("glyphicon-unlock");
    }
}

function delete_current_cookie() {
    let cookie_domain = $('#domain').val();
    let cookie_name = $('#name').val();
    
    if (cookie_domain in protected_cookies && protected_cookies[cookie_domain].indexOf(cookie_name) !== -1) {
        return;
    }

    var params = {
        url: vAPI.getHostUrl_from_UI(),
        name: cookie_name,
        storeId: $('#store').val(),
    };

    chrome.cookies.remove(params)
    .then((cookie) => {
        console.log({"Removed:": cookie});
        if (cookie === null) {
            $("#delete_button span").addClass("button-error");
        } else {
            $("#delete_button span").removeClass("button-error");
            disable_cookie_details();
            reset_cookie_details();

            if (!select_ideal_remaining_element($('#cookie-list').find('li.active'))) {
                if (!select_ideal_remaining_element($('#domain-list').find('li.active'))) {
                    actualizeDomains();
                }
            } else {
                update_selected_domain_badges();
            }
        }
    })
    .catch(err => console.error(err));
}

function update_selected_domain_badges() {
    let $current_cookies = $('#cookie-list').find('li');
    let $selected_domain = $('#domain-list').find('li.active');

    $selected_domain.find('.badge').text($current_cookies.length);

    var unique = [];
    let store_id;
    $current_cookies.each(function() {
        store_id = $(this).data('cookie').storeId;
        if ((store_id !== '0') && (store_id !== 'default') && (unique.indexOf(store_id) === -1)) {
            unique.push(store_id);
        }
    });

    $selected_domain.find('.store-badge').remove();

    for (let storeId of unique) {
        let store = storesData[storeId];
        if (store) {
            $selected_domain.append(get_store_badge_element(store.colorCode, store.iconUrl, store.name));
        }
    }
}

function update_skin(skin) {
    if (skin === 'default') {
        $('#custom_theme').remove();
    } else {
        $('<link>')
        .appendTo('head')
        .attr({
            id: 'custom_theme',
            type: 'text/css',
            rel: 'stylesheet',
            href: skin + '.css'
        });
    }
}

function select_ideal_remaining_element($selected_element) {
    let $next = $selected_element.next();
    if ($next.length === 1) {
        $next.click();
        $selected_element.remove();
        return true;
    } else {
        let $prev = $selected_element.prev();
        if ($prev.length === 1) {
            $prev.click();
            $selected_element.remove();
            return true;
        }
        return false;
    }
}

function get_store_badge_element(background_color, icon_url, store_name, class_name) {
    let store_badge = document.createElement("span");
    store_badge.className = (class_name !== undefined) ? class_name : "store-badge";
    store_badge.title = store_name;
    store_badge.style['background-color'] = background_color;
    store_badge.style['mask'] = 'url(' + icon_url + ') no-repeat 50% 50%';
    store_badge.style['mask-size'] = 'cover';
    return store_badge;
}

var cookies_onChangedListener = (function(changeInfo) {
    let cookie_domain = $('#domain').val();

    if (changeInfo.cookie.domain === cookie_domain) {
        if (changeInfo.cause === 'explicit') {
            last_selected_cookie_index = $('#cookie-list').find('li.active').index();
            $('#domain-list').find('li.active').trigger('click', true);
        }
    } else {
        actualizeDomains();
    }
});

/*********** Global variables ***********/
var $current_selected_list = $('#domain-list');
var last_selected_cookie_index;
var context_menu_elements;
var protected_cookies;
var display_deletion_alert;
var addon_window_type;
var storesData = {};

}));
