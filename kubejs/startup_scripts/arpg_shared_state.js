// The container for server-script state that must be the same object in every load of the server
// scripts (see arpgShared in server_scripts/00_arpg_config.js). Only startup scripts may assign to
// `global`; server scripts can then read this object and change what is inside it.
global.arpgShared = {}
