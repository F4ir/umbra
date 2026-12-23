// IP grabbers: links made to find out the IP address of whoever opens them.
import { company } from './companies.js';
// The addresses Grabify offers its users, collected by DeGrabify (CC0).
export const GRAB = 'https://gist.githubusercontent.com/JonasLong/82e98e4072ba592f130edc53cdaa386d/raw/DeGrabify%2520Plain%2520Domain%2520Blocklist';
// Someone else keeps that list, so it can never stop a well-known company, and never a whole ending like "com".
export const readGrab = text => [...new Set(text.toLowerCase().split(/\r?\n/).map(l => l.trim()).filter(l => /^([a-z0-9-]+\.)+[a-z][a-z0-9-]+$/.test(l) && !company(l)))].slice(0, 1000);
// Unknown ones that say what they are in their name. Not "clipgrab" or "iplogistics".
export const GRAB_NAME = '^https?://([^/?#]*[.-])?(grabify|ip-?(logger|grabber|graber|grab|snatcher|stealer|puller|catcher)s?[0-9]*[.-]|iplogs?\\.)[^/?#]*';
