/*
 *  Cookie Quick Manager: Options page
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
        $('#import_protected_cookies').change(function() {
            set_option({'import_protected_cookies': $(this).is(':checked')});
        });
        
        $('#delete_all_on_restart').change(function() {
            set_option({'delete_all_on_restart': $(this).is(':checked')});
        });
        
        $('#prevent_protected_cookies_deletion').change(function() {
            set_option({'prevent_protected_cookies_deletion': $(this).is(':checked')});
        });
        
        $('#skin').change(function() {
            set_option({'skin': $(this).val()});
        });
        
        $('#open_in_new_tab').change(function() {
            set_option({'open_in_new_tab': $(this).is(':checked')});
        });
        
        $('#display_deletion_alert').change(function() {
            set_option({'display_deletion_alert': $(this).is(':checked')});
        });
        
        $('#template').change(function() {
            set_option({'template': $(this).val()});
        });
        
        $('#resetUserDataButton').click(function() {
            if (confirm('Are you sure you want to reset all settings?')) {
                chrome.storage.local.clear();
                get_options();
            }
        });
        
        $('#backupUserDataButton').click(function() {
            chrome.storage.local.get().then((items) => {
                download({
                    'url': 'data:text/plain,' + encodeURIComponent(JSON.stringify(items, null, 2)),
                    'filename': 'userdata_cookie_quick_manager.json'
                });
            });
        });
        
        $("#restoreUserDataButton").click(function(event) {
            var restoreFilePicker = document.getElementById("restoreFilePicker");
            if (restoreFilePicker) {
                restoreFilePicker.click();
            }
            event.preventDefault();
        });
        
        $('#restoreFilePicker').change(function(event) {
            var file = event.target.files[0];
            if (!file) return;

            var reader = new FileReader();
            reader.onload = function(event) {
                try {
                    set_option(JSON.parse(event.target.result));
                    get_options();
                    alert('Settings restored successfully!');
                } catch (e) {
                    alert('Error restoring settings: Invalid JSON file');
                }
            };
            reader.readAsText(file);
        });
        
        $("#show_delete_all_on_restart").click(function(event) {
            $('#delete_all_on_restart_info').toggle();
        });

        $("#unprotectSelectedCookies").click(function(event) {
            let protected_cookies = {};

            for (let unchecked_item of $('#protected-cookie-tree').treeview('getUnchecked')) {
                if (!unchecked_item.nodes) continue;

                let unchecked_items = [];
                for (let node of unchecked_item.nodes)
                    unchecked_items.push(node.text);

                protected_cookies[unchecked_item.text] = unchecked_items;
            }

            for (let checked_item of $('#protected-cookie-tree').treeview('getChecked')) {
                if (!checked_item.nodes) continue;

                let unchecked_items = [];
                for (let node of checked_item.nodes) {
                    if (!node.state.checked)
                        unchecked_items.push(node.text);
                }

                if (unchecked_items.length)
                    protected_cookies[checked_item.text] = unchecked_items;
            }

            chrome.storage.local.set({"protected_cookies": protected_cookies});
            build_treeview();
        });

        $('#my-protected-cookies-toggle').click(function(event) {
            build_treeview();
        });

        // Initialize
        get_options();
    });

    /*********** Utils ***********/
    function set_option(option_object) {
        chrome.storage.local.set(option_object).catch((error) => {
            console.log(`set_option_error: ${error}`);
        });
    }

    function get_options() {
        chrome.storage.local.get({
            delete_all_on_restart: false,
            import_protected_cookies: false,
            prevent_protected_cookies_deletion: true,
            skin: 'default',
            open_in_new_tab: true,
            display_deletion_alert: true,
            template: 'JSON',
        }).then((items) => {
            $('#delete_all_on_restart').prop('checked', items.delete_all_on_restart);
            $('#import_protected_cookies').prop('checked', items.import_protected_cookies);
            $('#prevent_protected_cookies_deletion').prop('checked', items.prevent_protected_cookies_deletion);
            $('#skin').val(items.skin);
            $('#open_in_new_tab').prop('checked', items.open_in_new_tab);
            $('#display_deletion_alert').prop('checked', items.display_deletion_alert);
            $('#template').val(items.template);
        });
    }

    function download(options) {
        const blob = new Blob([decodeURIComponent(options.url.split(',')[1])], {type: 'application/json'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = options.filename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 100);
    }

    function build_treeview() {
        chrome.storage.local.get({
            protected_cookies: {},
        }).then((items) => {
            let tree_data = [];
            
            for (let domain in items.protected_cookies) {
                let domain_node = {
                    text: domain,
                    nodes: [],
                    state: { checked: true, expanded: false }
                };
                
                for (let cookie_name of items.protected_cookies[domain]) {
                    domain_node.nodes.push({
                        text: cookie_name,
                        state: { checked: true }
                    });
                }
                
                if (domain_node.nodes.length > 0) {
                    tree_data.push(domain_node);
                }
            }

            if (tree_data.length === 0) {
                $('#protected-cookie-tree').html('<p class="text-muted">No protected cookies</p>');
                return;
            }

            $('#protected-cookie-tree').treeview({
                data: tree_data,
                showCheckbox: true,
                levels: 1,
                onNodeChecked: function(event, node) {
                    // Propagate check state
                },
                onNodeUnchecked: function(event, node) {
                    // Propagate uncheck state
                }
            });
        });
    }

}));
