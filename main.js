
/* =========================================
   NEXUS WEALTH PARTNERS
   COMPLETE MAIN JAVASCRIPT
========================================= */


/* =========================================
   1. SUPABASE CONNECTION
========================================= */

const SUPABASE_URL =
    "https://lzvtgxittsdhgjnfzdpk.supabase.co";

const SUPABASE_ANON_KEY =
    "sb_publishable_191rkqJFaFYGbZxZMAzFPQ_DyMa5wi0";

if (!window.supabase) {
    throw new Error(
        "Supabase library not loaded. Check index.html script order."
    );
}

const nexusSupabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);



/* =========================================
   2. NEXUS PAYSTACK PAYMENT CALLBACKS

   SAVINGS: NEXUS_
   PENSION: NWP-PEN-

   Each payment type has a separate
   verification process.
========================================= */


/* =========================================
   SAVINGS PAYMENT CALLBACK
========================================= */

let nexusPaymentCallbackStarted = false;

async function handleNexusPaymentCallback() {

    const url = new URL(window.location.href);

    const reference =
        url.searchParams.get("reference") ||
        url.searchParams.get("trxref");

    if (!reference || !/^NEXUS_[a-f0-9]{32}$/i.test(reference)) {
        return;
    }

    if (nexusPaymentCallbackStarted) {
        return;
    }

    nexusPaymentCallbackStarted = true;

    try {

        console.log("NEXUS: Savings payment reference detected:", reference);

        const {
            data: sessionData,
            error: sessionError
        } = await nexusSupabase.auth.getSession();

        if (sessionError) throw sessionError;

        const session = sessionData.session;

        if (!session?.user || !session.access_token) {

            nexusPaymentCallbackStarted = false;

            showLogin();

            showMessage(
                "Please log in to verify your Savings deposit. " +
                "Your payment reference has been preserved."
            );

            return;
        }

        const response = await fetch(
            `${SUPABASE_URL}/functions/v1/nexus-verify-deposit`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "apikey": SUPABASE_ANON_KEY,
                    "Authorization": `Bearer ${session.access_token}`
                },

                body: JSON.stringify({
                    reference: reference
                })
            }
        );

        const result = await response.json().catch(() => null);

        if (!response.ok || !result || result.success !== true) {

            throw new Error(
                result?.message ||
                `Savings deposit verification failed. HTTP status: ${response.status}`
            );
        }

        url.searchParams.delete("reference");
        url.searchParams.delete("trxref");

        window.history.replaceState(
            {},
            document.title,
            url.pathname + url.search + url.hash
        );

        showMessage(
            result.already_processed
                ? "This Savings deposit has already been credited."
                : "Savings deposit successful! Your wallet has been credited."
        );

        await loadDashboard(session.user);

    } catch (error) {

        console.error("NEXUS SAVINGS VERIFICATION ERROR:", error);

        nexusPaymentCallbackStarted = false;

        showMessage(
            "We could not complete your Savings deposit verification.\n\n" +
            "Reason: " + (error.message || "Unknown error") +
            "\n\nPayment reference: " + reference +
            "\n\nYour payment has not been marked as credited."
        );
    }
}


/* =========================================
   PENSION PAYMENT CALLBACK

   IMPORTANT:
   Pension verification is performed by
   the separate server-side Paystack webhook.

   The browser must NEVER call the Savings
   verification function for Pension payments.
========================================= */

let nexusPensionPaymentCallbackStarted = false;

async function handleNexusPensionPaymentCallback() {

    const url = new URL(window.location.href);

    const reference =
        url.searchParams.get("reference") ||
        url.searchParams.get("trxref");

    if (
        !reference ||
        !/^NWP-PEN-[A-F0-9]{32}$/i.test(reference)
    ) {
        return;
    }

    if (nexusPensionPaymentCallbackStarted) {
        return;
    }

    nexusPensionPaymentCallbackStarted = true;

    try {

        console.log(
            "NEXUS: Pension payment return detected:",
            reference
        );

        const {
            data: sessionData,
            error: sessionError
        } = await nexusSupabase.auth.getSession();

        if (sessionError) {
            throw sessionError;
        }

        const session = sessionData.session;

        if (!session?.user) {

            nexusPensionPaymentCallbackStarted = false;

            showLogin();

            showMessage(
                "Please log in to view your Pension payment status. " +
                "Your Pension payment reference has been preserved."
            );

            return;
        }

        /*
           The separate Pension Paystack webhook
           independently verifies the transaction.

           Do not call nexus-verify-deposit here.
           Do not credit the Pension balance here.
        */

        await loadDashboard(session.user);

        url.searchParams.delete("reference");
        url.searchParams.delete("trxref");

        window.history.replaceState(
            {},
            document.title,
            url.pathname + url.search + url.hash
        );

        showMessage(
            "Your Pension payment return was received. " +
            "NEXUS will credit your single Pension balance only " +
            "after the separate server-side Paystack verification succeeds. " +
            "If verification is still processing, refresh your account shortly."
        );

        console.log(
            "NEXUS: Pension dashboard refreshed. " +
            "Server-side verification remains authoritative."
        );

    } catch (error) {

        console.error(
            "NEXUS PENSION PAYMENT CALLBACK ERROR:",
            error
        );

        nexusPensionPaymentCallbackStarted = false;

        showMessage(
            "We could not refresh your Pension payment status.\n\n" +
            "Reason: " + (error.message || "Unknown error") +
            "\n\nPayment reference: " + reference +
            "\n\nYour Pension balance has not been credited by this browser callback."
        );
    }
}



/* =========================================
   3. GET HTML ELEMENTS
========================================= */

const websiteHeader = document.getElementById("websiteHeader");
const websiteFooter = document.getElementById("websiteFooter");
const publicMain = document.getElementById("publicMain");

const registerSection = document.getElementById("register");
const loginSection = document.getElementById("login");
const forgotPasswordSection = document.getElementById("forgotPassword");

const memberDashboard = document.getElementById("memberDashboard");

const registrationForm = document.getElementById("registrationForm");
const loginForm = document.getElementById("loginForm");
const forgotPasswordForm = document.getElementById("forgotPasswordForm");

const publicSections = [
    document.getElementById("home"),
    document.getElementById("about"),
    document.getElementById("savings")
].filter(Boolean);


/* =========================================
   4. HELPER FUNCTIONS
========================================= */

function getElement(id) {
    return document.getElementById(id);
}

function showMessage(message) {
    alert(message);
}

function formatMoney(amount) {
    return new Intl.NumberFormat("en-GH", {
        style: "currency",
        currency: "GHS",
        minimumFractionDigits: 2
    }).format(Number(amount) || 0);
}

function getFirstName(fullName) {
    return String(fullName || "Member").trim().split(/\s+/)[0];
}


/* =========================================
   5. HIDE AUTHENTICATION SCREENS
========================================= */

function hideAuthenticationScreens() {

    if (registerSection) {
        registerSection.classList.remove("active");
    }

    if (loginSection) {
        loginSection.classList.remove("active");
    }

    if (forgotPasswordSection) {
        forgotPasswordSection.classList.remove("active");
    }
}


/* =========================================
   6. HIDE MEMBER DASHBOARD
========================================= */


function hideMemberDashboard() {

    if (memberDashboard) {

        memberDashboard.style.display = "none";

        memberDashboard.classList.remove(
            "mobile-inner-page",
            "nexus-support-recovery-mode"
        );

        memberDashboard.style.paddingTop = "";
    }
}


/* =========================================
   7. SHOW PUBLIC HOMEPAGE
========================================= */

function showPublicHome() {

    hideAuthenticationScreens();
    hideMemberDashboard();

    publicSections.forEach(section => {
        section.style.display = "";
    });

    if (websiteHeader) websiteHeader.style.display = "";
    if (websiteFooter) websiteFooter.style.display = "";
    if (publicMain) publicMain.style.display = "";

    closeNexusNotificationMenu();

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


/* =========================================
   8. SHOW LOGIN
========================================= */

function showLogin() {

    hideAuthenticationScreens();
    hideMemberDashboard();

    publicSections.forEach(section => {
        section.style.display = "none";
    });

    if (loginSection) loginSection.classList.add("active");

    if (websiteHeader) websiteHeader.style.display = "none";
    if (websiteFooter) websiteFooter.style.display = "none";
    if (publicMain) publicMain.style.display = "block";

    window.scrollTo(0, 0);
}


/* =========================================
   9. SHOW REGISTRATION
========================================= */

function showRegistration() {

    hideAuthenticationScreens();
    hideMemberDashboard();

    publicSections.forEach(section => {
        section.style.display = "none";
    });

    if (registerSection) registerSection.classList.add("active");

    if (websiteHeader) websiteHeader.style.display = "none";
    if (websiteFooter) websiteFooter.style.display = "none";
    if (publicMain) publicMain.style.display = "block";

    window.scrollTo(0, 0);
}


/* =========================================
   10. SHOW FORGOT PASSWORD
========================================= */

function showForgotPassword() {

    hideAuthenticationScreens();
    hideMemberDashboard();

    publicSections.forEach(section => {
        section.style.display = "none";
    });

    if (forgotPasswordSection) {
        forgotPasswordSection.classList.add("active");
    }

    if (websiteHeader) websiteHeader.style.display = "none";
    if (websiteFooter) websiteFooter.style.display = "none";
    if (publicMain) publicMain.style.display = "block";

    window.scrollTo(0, 0);
}




/* =========================================
   11. MEMBER DASHBOARD NAVIGATION
   SAVINGS + PENSION + MOBILE RESPONSIVENESS
========================================= */

let currentDashboardView = "home";

function setMobileDashboardView(screen, shouldScroll = true) {

    const isMobile = window.matchMedia("(max-width: 700px)").matches;

    const dashboard = getElement("memberDashboard");
    const homeHeader = getElement("mobileHomeHeader");
    const screenHeader = getElement("mobileScreenHeader");
    const screenTitle = getElement("mobileScreenTitle");
    const backButton = getElement("mobileBackButton");

    const screenTitles = {
        home: "My Dashboard",
        transactions: "Transactions",
        pendingWithdrawals: "Pending Withdrawals",
        savings: "My Savings",
        pension: "My Pension",
        profile: "My Profile",
        support: "Customer Support"
    };

    const allSections = [
        ".home-dashboard-content",
        "#pendingWithdrawals",
        "#memberTransactions",
        "#memberSavings",
        "#memberPension",
        "#memberProfile",
        "#memberSupport"
    ];

    const screenSections = {

        home: [
            ".home-dashboard-content"
        ],

        transactions: [
            "#memberTransactions"
        ],

        pendingWithdrawals: [
            "#pendingWithdrawals"
        ],

        savings: [
            ".dashboard-content-grid",
            "#memberSavings"
        ],

        pension: [
            "#memberPension"
        ],

        profile: [
            "#memberProfile"
        ],

        support: [
            "#memberSupport"
        ]

    };

    if (!screenSections[screen]) {
        screen = "home";
    }

    currentDashboardView = screen;

    /* RESTORE ALL SECTIONS FIRST */

    allSections.forEach(selector => {

        document.querySelectorAll(
            "#memberDashboard " + selector
        ).forEach(element => {

            if (element && element.classList) {
                element.classList.remove("mobile-view-hidden");
                element.style.display = "";
            }

        });

    });

    document.querySelectorAll(
        "#memberDashboard .dashboard-content-grid"
    ).forEach(element => {

        if (element && element.classList) {
            element.classList.remove("mobile-savings-visible");
        }

    });

    /* DESKTOP VIEW */

    if (!isMobile) {

        document.body.classList.remove("mobile-inner-page");

        if (dashboard) {
            dashboard.classList.remove("mobile-inner-page");
            dashboard.style.paddingTop = "";
        }

        if (homeHeader) homeHeader.style.display = "none";
        if (screenHeader) screenHeader.style.display = "none";
        if (backButton) backButton.style.display = "none";

        const desktopTargets = {
            home: ".dashboard-heading",
            transactions: "#memberTransactions",
            pendingWithdrawals: "#pendingWithdrawals",
            savings: "#memberSavings",
            pension: "#memberPension",
            profile: "#memberProfile",
            support: "#memberSupport"
        };

        document.querySelectorAll(
            ".member-navigation a[data-screen]"
        ).forEach(link => {

            if (link && link.classList) {
                link.classList.toggle(
                    "active",
                    link.dataset.screen === screen
                );
            }

        });

        if (shouldScroll) {

            const target = document.querySelector(
                desktopTargets[screen] || ".dashboard-heading"
            );

            if (target) {
                target.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }

        }

        return;
    }

    /* MOBILE VIEW: HIDE ALL SCREENS FIRST */

    allSections.forEach(selector => {

        document.querySelectorAll(
            "#memberDashboard " + selector
        ).forEach(element => {

            element.classList.add("mobile-view-hidden");
            element.style.display = "none";

        });

    });

    /* SHOW SELECTED SCREEN */

    screenSections[screen].forEach(selector => {

        document.querySelectorAll(
            "#memberDashboard " + selector
        ).forEach(element => {

            element.classList.remove("mobile-view-hidden");
            element.style.display = "";

        });

    });

    /* SAVINGS OVERVIEW */

    if (screen === "savings") {

        const savingsWrapper = document.querySelector(
            "#memberDashboard .dashboard-content-grid"
        );

        if (savingsWrapper) {
            savingsWrapper.classList.add("mobile-savings-visible");
            savingsWrapper.style.display = "grid";
        }

    }

    /* CONTROL MOBILE HEADERS */

    if (screen === "home") {

        document.body.classList.remove("mobile-inner-page");

        if (dashboard) {
            dashboard.classList.remove("mobile-inner-page");
            dashboard.style.paddingTop = "";
        }

        if (homeHeader) {
            homeHeader.style.display = "flex";
        }

        if (screenHeader) {
            screenHeader.style.display = "none";
        }

    } else {

        document.body.classList.add("mobile-inner-page");

        if (dashboard) {
            dashboard.classList.add("mobile-inner-page");
            dashboard.style.paddingTop = "";
        }

        if (homeHeader) {
            homeHeader.style.display = "none";
        }

        if (screenHeader) {
            screenHeader.style.display = "flex";
        }

    }

    if (screenTitle) {
        screenTitle.textContent = screenTitles[screen];
    }

    if (backButton) {
        backButton.style.display =
            screen === "home" ? "none" : "flex";
    }

    document.querySelectorAll(
        ".member-navigation a[data-screen]"
    ).forEach(link => {

        link.classList.toggle(
            "active",
            link.dataset.screen === screen
        );

    });

    if (shouldScroll) {

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    }

}


/* BACK BUTTON */

const mobileBackButton = getElement("mobileBackButton");

if (mobileBackButton) {

    mobileBackButton.addEventListener("click", function(event) {

        event.preventDefault();

        setMobileDashboardView("home");

    });

}


/* KEEP OLD FUNCTION NAME WORKING */

function showMobileDashboardScreen(screen) {
    setMobileDashboardView(screen);
}

window.showMobileDashboardScreen = showMobileDashboardScreen;
window.setMobileDashboardView = setMobileDashboardView;


/* HANDLE SCREEN RESIZING */

window.addEventListener("resize", function() {

    if (
        memberDashboard &&
        memberDashboard.style.display !== "none"
    ) {

        setMobileDashboardView(currentDashboardView, false);

    }

});




/* =========================================
   12. SHOW MEMBER DASHBOARD
========================================= */

function showMemberDashboard() {

    hideAuthenticationScreens();

    publicSections.forEach(section => {
        section.style.display = "none";
    });

    if (websiteHeader) websiteHeader.style.display = "none";
    if (websiteFooter) websiteFooter.style.display = "none";

    if (memberDashboard) {
        memberDashboard.style.display = "block";
    }

    if (publicMain) {
        publicMain.style.display = "block";
    }

    setMobileDashboardView("home", false);

    window.scrollTo({
        top: 0,
        behavior: "instant"
    });
}


/* =========================================
   SUSPENDED MEMBER SUPPORT-ONLY ACCESS
========================================= */

function showSupportRecoveryView() {

    hideAuthenticationScreens();

    // Hide normal public content.
    publicSections.forEach(section => {
        section.style.display = "none";
    });

    if (websiteHeader) websiteHeader.style.display = "";
    if (websiteFooter) websiteFooter.style.display = "";

    if (publicMain) {
        publicMain.style.display = "block";
    }

    if (!memberDashboard) {
        showPublicHome();
        return;
    }

    // Add the recovery-only display rules once.
    if (!document.getElementById("nexusSupportRecoveryStyles")) {

        const style = document.createElement("style");

        style.id = "nexusSupportRecoveryStyles";

        style.textContent = `
            #memberDashboard.nexus-support-recovery-mode > :not(#memberSupport) {
                display: none !important;
            }

            #memberDashboard.nexus-support-recovery-mode #memberSupport {
                display: block !important;
                width: min(100% - 30px, 1000px);
                margin: 30px auto;
            }
        `;

        document.head.appendChild(style);
    }

    // Display only the customer support section.
    memberDashboard.classList.remove("mobile-inner-page");
    memberDashboard.classList.add("nexus-support-recovery-mode");
    memberDashboard.style.display = "block";

    document.body.classList.remove("mobile-inner-page");

    const supportSection = getElement("memberSupport");

    if (supportSection) {
        supportSection.classList.remove("mobile-view-hidden");
        supportSection.style.display = "block";
    }

    // Keep the authenticated session.
    initializeNexusSupport();

    refreshNexusSupport().catch(error => {
        console.error("Support recovery loading error:", error);
    });

    window.scrollTo({
        top: 0,
        behavior: "instant"
    });
}


/* =========================================
   13. NEXUS MEMBER NOTIFICATIONS
========================================= */

let nexusNotificationsInitialized = false;

document.addEventListener("DOMContentLoaded", function () {

    const notificationMenu = getElement("notificationMenu");

    if (
        notificationMenu &&
        notificationMenu.parentElement !== document.body
    ) {
        document.body.appendChild(notificationMenu);
    }

});


function formatNotificationDate(dateValue) {

    if (!dateValue) return "";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleString("en-GH", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}


function closeNexusNotificationMenu() {

    const menu = getElement("notificationMenu");
    const button = getElement("notificationButton");

    if (menu) {
        menu.hidden = true;
    }

    if (button) {
        button.setAttribute("aria-expanded", "false");
    }
}


async function loadNexusNotifications(user) {

    const notificationCount = getElement("notificationCount");
    const notificationList = getElement("notificationList");
    const markAllButton = getElement("markAllNotifications");

    if (!user || !notificationList) return;

    try {

        const { data, error } = await nexusSupabase
            .from("nexus_notifications")
            .select("id, title, message, type, is_read, created_at")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .limit(50);

        if (error) throw error;

        const notifications = data || [];

        const unreadCount = notifications.filter(
            notification => !notification.is_read
        ).length;

        const notificationButton = getElement("notificationButton");

        if (notificationButton) {

            notificationButton.classList.toggle(
                "has-unread",
                unreadCount > 0
            );

        }

        if (notificationCount) {

            notificationCount.textContent =
                unreadCount > 99 ? "99+" : String(unreadCount);

            notificationCount.hidden = unreadCount === 0;
        }

        if (markAllButton) {
            markAllButton.disabled = unreadCount === 0;
        }

        notificationList.replaceChildren();

        if (notifications.length === 0) {

            const empty = document.createElement("div");
            empty.className = "empty-notifications";

            const icon = document.createElement("span");
            icon.textContent = "🔔";

            const message = document.createElement("p");
            message.textContent = "No notifications yet.";

            empty.append(icon, message);
            notificationList.appendChild(empty);

            return;
        }

        notifications.forEach(notification => {

            const item = document.createElement("div");

            item.className = "nexus-notification-item";

            if (!notification.is_read) {
                item.classList.add("unread");
            }

            item.dataset.notificationId = notification.id;

            const content = document.createElement("div");
            content.className = "nexus-notification-content";

            const title = document.createElement("h4");
            title.textContent = notification.title || "Notification";

            const message = document.createElement("p");
            message.textContent = notification.message || "";

            const date = document.createElement("small");
            date.textContent = formatNotificationDate(
                notification.created_at
            );

            content.append(title, message, date);

            const status = document.createElement("span");
            status.className = "nexus-notification-status";
            status.textContent = notification.is_read ? "" : "●";

            item.append(content, status);

            item.addEventListener("click", async function() {

                if (!notification.is_read) {
                    await markNexusNotificationRead(notification.id);
                }

            });

            notificationList.appendChild(item);

        });

    } catch (error) {

        console.error("Notification loading error:", error);

        notificationList.replaceChildren();

        const empty = document.createElement("div");
        empty.className = "empty-notifications";

        const message = document.createElement("p");
        message.textContent = "Unable to load notifications.";

        empty.appendChild(message);
        notificationList.appendChild(empty);
    }
}


async function markNexusNotificationRead(notificationId) {

    try {

        const { error } = await nexusSupabase.rpc(
            "mark_nexus_notification_read",
            {
                p_notification_id: notificationId
            }
        );

        if (error) throw error;

        const { data, error: authError } =
            await nexusSupabase.auth.getUser();

        if (authError) throw authError;

        if (data.user) {
            await loadNexusNotifications(data.user);
        }

    } catch (error) {

        console.error(
            "Could not mark notification as read:",
            error
        );

        showMessage("Unable to update this notification.");

    }
}


async function markAllNexusNotificationsRead() {

    const button = getElement("markAllNotifications");

    if (button) {
        button.disabled = true;
    }

    try {

        const { error } = await nexusSupabase.rpc(
            "mark_all_nexus_notifications_read"
        );

        if (error) throw error;

        const { data, error: authError } =
            await nexusSupabase.auth.getUser();

        if (authError) throw authError;

        if (data.user) {
            await loadNexusNotifications(data.user);
        }

    } catch (error) {

        console.error(
            "Could not mark all notifications as read:",
            error
        );

        if (button) {
            button.disabled = false;
        }

        showMessage("Unable to mark all notifications as read.");

    }
}


function initializeNexusNotifications() {

    if (nexusNotificationsInitialized) return;

    const notificationButton = getElement("notificationButton");
    const notificationMenu = getElement("notificationMenu");
    const markAllButton = getElement("markAllNotifications");

    if (!notificationButton || !notificationMenu) {

        console.warn(
            "Notification HTML elements were not found."
        );

        return;
    }

    notificationButton.addEventListener("click", async function() {

        const isOpening = notificationMenu.hidden;

        notificationMenu.hidden = !isOpening;

        notificationButton.setAttribute(
            "aria-expanded",
            String(isOpening)
        );

        if (isOpening) {

            const { data, error } =
                await nexusSupabase.auth.getUser();

            if (error) {
                console.error("Notification user check error:", error);
                return;
            }

            if (data.user) {
                await loadNexusNotifications(data.user);
            }

        }

    });

    if (markAllButton) {

        markAllButton.addEventListener("click", function() {
            markAllNexusNotificationsRead();
        });

    }

    document.addEventListener("click", function(event) {

        const notificationArea = notificationButton.closest(
            ".notification-area"
        );

        if (
            notificationArea &&
            !notificationArea.contains(event.target)
        ) {
            closeNexusNotificationMenu();
        }

    });

    document.addEventListener("keydown", function(event) {

        if (event.key === "Escape") {
            closeNexusNotificationMenu();
        }

    });

    nexusNotificationsInitialized = true;
}


/* =========================================
   14. DISPLAY MEMBER INFORMATION
========================================= */

function displayMemberInformation(user, profile) {

    const fullName =
        profile?.full_name ||
        user.user_metadata?.full_name ||
        "Member";

    const firstName = getFirstName(fullName);

    const phone =
        profile?.phone ||
        user.user_metadata?.phone ||
        "";

    const memberId = profile?.member_id || "Pending";

    const accountStatus =
        profile?.status ||
        user.user_metadata?.status ||
        "Active";

    if (getElement("memberFirstName")) {
        getElement("memberFirstName").textContent = firstName;
    }

    if (getElement("profileName")) {
        getElement("profileName").textContent = fullName;
    }

    if (getElement("profileEmail")) {
        getElement("profileEmail").textContent = user.email || "";
    }

    if (getElement("profilePhone")) {
        getElement("profilePhone").textContent = phone;
    }

    if (getElement("memberId")) {
        getElement("memberId").textContent = memberId;
    }

    if (getElement("accountMemberId")) {
        getElement("accountMemberId").textContent = memberId;
    }

    if (getElement("profileMemberId")) {
        getElement("profileMemberId").textContent = memberId;
    }

    const statusElement = getElement("accountStatus");

    if (statusElement) {
        statusElement.textContent = accountStatus;
    }
}


/* =========================================
   15. LOAD MEMBER PROFILE
========================================= */



async function loadMemberProfile(user) {

    if (!user?.id) {
        throw new Error("Authentication is required.");
    }

    const { data, error } = await nexusSupabase
        .from("profiles")
        .select("full_name, phone, member_id, status")
        .eq("id", user.id)
        .maybeSingle();

    if (error) {
        console.error("Profile loading error:", error);
        throw error;
    }

    if (!data) {
        throw new Error(
            "Your member profile was not found. Please contact support."
        );
    }

    // Verify ordinary member account status.
    if (String(data.status || "").toLowerCase() !== "active") {
        throw new Error(
            "Your ordinary member account is not active. Please contact NEXUS WEALTH PARTNERS support."
        );
    }

    // Save verified account-holder details for statement exports.
   memberStatementAccount = {
      full_name:
         data.full_name ||
         user.user_metadata?.full_name ||
         "Member",
      
      member_id: data.member_id || "Pending",
      
      phone:
         data.phone ||
         user.user_metadata?.phone ||
         "Not provided",
      
      email: user.email || "Not provided",
      
      account_status: data.status || "Active"
   };
   
   // Display member information on the dashboard.
   displayMemberInformation(user, data);
   
   return data;
}



/* =========================================
   16. LOAD MEMBER WALLET
========================================= */

async function loadMemberWallet(user) {

    if (!user) {
        throw new Error("Member authentication is required.");
    }

    const { data, error } = await nexusSupabase
        .from("wallets")
        .select("balance, total_deposits, total_withdrawals")
        .eq("user_id", user.id)
        .maybeSingle();

    if (error) {
        console.error("Wallet loading error:", error);
        throw error;
    }

    if (!data) {
        throw new Error("Your wallet record was not found.");
    }

    const actualBalance = Number(data.balance) || 0;

    const deposits = Number(data.total_deposits) || 0;
    const withdrawals = Number(data.total_withdrawals) || 0;

    if (
        !Number.isFinite(actualBalance) ||
        actualBalance < 0
    ) {
        throw new Error("Your wallet balance is invalid.");
    }

    const {
        data: requests,
        error: requestError
    } = await nexusSupabase
        .from("withdrawal_requests")
        .select("amount, status")
        .eq("user_id", user.id)
        .in("status", ["pending", "processing"]);

    if (requestError) {
        console.error("Withdrawal loading error:", requestError);
        throw requestError;
    }

    const pendingWithdrawals = (requests || []).reduce(
        (total, request) => {

            const amount = Number(request.amount);

            if (!Number.isFinite(amount) || amount < 0) {
                return total;
            }

            return total + amount;

        },
        0
    );

    const currentBalance = actualBalance;

    const availableBalance = Math.max(
        0,
        actualBalance - pendingWithdrawals
    );

    [
        "walletBalance",
        "walletBalanceDisplay",
        "depositCurrentBalance",
        "totalSavingsBalance"
    ].forEach(id => {

        const element = getElement(id);

        if (element) {
            element.textContent = formatMoney(currentBalance);
        }

    });

    [
        "walletAvailableBalance",
        "availableBalance"
    ].forEach(id => {

        const element = getElement(id);

        if (element) {
            element.textContent = formatMoney(availableBalance);
        }

    });

    const pendingCard = getElement("walletPendingWithdrawals");

    if (pendingCard) {
        pendingCard.textContent = formatMoney(pendingWithdrawals);
    }

    [
        "walletTotalDeposits",
        "totalDeposits"
    ].forEach(id => {

        const element = getElement(id);

        if (element) {
            element.textContent = formatMoney(deposits);
        }

    });

    const totalWithdrawalsElement = getElement(
        "walletTotalWithdrawals"
    );

    if (totalWithdrawalsElement) {
        totalWithdrawalsElement.textContent =
            formatMoney(withdrawals);
    }

    return {
        ...data,
        actual_balance: actualBalance,
        balance: currentBalance,
        available_balance: availableBalance,
        reserved_withdrawals: pendingWithdrawals
    };
}




/* =====================================================
   16A. NEXUS MEMBER PENSION
   ACCOUNT DETAILS + SUBACCOUNTS + REQUEST HISTORY

   SIMULATION ONLY

   No real pension payments.
   No wallet deductions.
   No pension balance credits.
   No ledger postings.
===================================================== */


/* =========================================
   PENSION REQUEST STATE
========================================= */

let memberPensionRequestEnabled = false;




/* =========================================
   LOAD MEMBER PENSION INFORMATION
   SINGLE PENSION BALANCE MODEL
   SIMULATION ONLY
========================================= */

async function loadMemberPension(user) {

    if (!user?.id) {
        throw new Error("Member authentication is required.");
    }

    /* =====================================
       GET DASHBOARD ELEMENTS
    ===================================== */

    const balanceElement =
        getElement("memberPensionBalance");

    const dashboardBalance =
        getElement("dashboardPensionBalance");

    const pensionPageBalanceElement =
       getElement("pensionAccountBalance");

    const accountNumberElement =
        getElement("pensionAccountNumber");

    const accountStatusElement =
        getElement("pensionAccountStatus");

    const sectorElement =
        getElement("pensionMemberSector");

    const classificationElement =
        getElement("pensionClassification");

    const contributionTotalElement =
        getElement("pensionTotalContributions");

    const lastContributionElement =
        getElement("pensionLastContribution");

    const contributionCountElement =
        getElement("pensionContributionCount");

    const maturedBalanceElement =
        getElement("pensionMaturedBalance");

    const unmaturedBalanceElement =
        getElement("pensionUnmaturedBalance");

    const maturedCountElement =
        getElement("pensionMaturedContributionCount");

    const unmaturedCountElement =
        getElement("pensionUnmaturedContributionCount");

    const availableMaturedElement =
        getElement("pensionAvailableMaturedBalance");

    const contributionList =
        getElement("pensionContributionList");

    const withdrawalList =
        getElement("pensionWithdrawalList");

    const destinationSelect =
        getElement("depositDestination");

    const pensionOption =
        destinationSelect?.querySelector(
            'option[value="pension"]'
        );

    const openingPanel =
        getElement("pensionAccountOpeningPanel");

    const openingButton =
        getElement("openPensionAccountButton");

    const pensionAccountContent =
        getElement("pensionAccountContent");

    const openingMessage =
        getElement("pensionAccountOpeningMessage");


    /* =====================================
       INITIAL DISPLAY
    ===================================== */

    const displayZero = [
    balanceElement,
    dashboardBalance,
    pensionPageBalanceElement,
    contributionTotalElement,
    maturedBalanceElement,
    unmaturedBalanceElement,
    availableMaturedElement
];

    displayZero.forEach(element => {
        if (element) {
            element.textContent = formatMoney(0);
        }
    });

    if (accountNumberElement) {
        accountNumberElement.textContent = "Loading...";
    }

    if (accountStatusElement) {
        accountStatusElement.textContent = "Loading...";
    }

    if (sectorElement) {
        sectorElement.textContent = "Not verified";
    }

    if (classificationElement) {
        classificationElement.textContent = "Pending verification";
    }

    if (lastContributionElement) {
        lastContributionElement.textContent = "No contribution received";
    }

    if (contributionCountElement) {
        contributionCountElement.textContent = "0";
    }

    if (maturedCountElement) {
        maturedCountElement.textContent = "0";
    }

    if (unmaturedCountElement) {
        unmaturedCountElement.textContent = "0";
    }

    if (contributionList) {
        contributionList.replaceChildren();
    }

    if (withdrawalList) {
        withdrawalList.replaceChildren();
    }

    memberPensionRequestEnabled = false;


    /* =====================================
       SMALL DISPLAY HELPERS
    ===================================== */

    function formatPensionDate(value) {

        if (!value) {
            return "Not available";
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Not available";
        }

        return date.toLocaleString("en-GH", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
            hour12: true
        });
    }


    function addTableCell(row, value, className) {

        const cell = document.createElement("td");

        cell.textContent =
            value === null || value === undefined || value === ""
                ? "—"
                : String(value);

        if (className) {
            cell.className = className;
        }

        row.appendChild(cell);

        return cell;
    }


    function showTableMessage(tableBody, message, columnCount) {

        if (!tableBody) return;

        tableBody.replaceChildren();

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = columnCount;
        cell.textContent = message;

        row.appendChild(cell);
        tableBody.appendChild(row);
    }


    /* =====================================
       LOAD MAIN PENSION ACCOUNT
    ===================================== */

    const {
        data: account,
        error: accountError
    } = await nexusSupabase
        .from("nexus_pension_accounts")
        .select(`
            id,
            account_number,
            currency,
            balance,
            status,
            member_sector,
            mandatory_scheme_status,
            classification_verified_at
        `)
        .eq("user_id", user.id)
        .neq("status", "closed")
        .maybeSingle();


    if (accountError) {

        console.error(
            "Pension account loading error:",
            accountError
        );

        if (pensionAccountContent) {
            pensionAccountContent.hidden = true;
        }

        if (openingPanel) {
            openingPanel.hidden = false;
        }

        if (openingButton) {
            openingButton.disabled = true;
        }

        if (openingMessage) {
            openingMessage.textContent =
                "We could not verify your Pension account. Please refresh or contact support.";
        }

        throw accountError;
    }


    /* =====================================
       HANDLE ACCOUNT NOT YET OPENED
    ===================================== */

    if (!account?.id) {

        if (pensionAccountContent) {
            pensionAccountContent.hidden = true;
        }

        if (openingPanel) {
            openingPanel.hidden = false;
        }

        if (openingButton) {
            openingButton.disabled = false;
            openingButton.textContent = "Create Pension Account";
        }

        if (openingMessage) {
            openingMessage.textContent =
                "Open a Pension account to begin using this service.";
        }

        if (accountNumberElement) {
            accountNumberElement.textContent = "Not yet created";
        }

        if (accountStatusElement) {
            accountStatusElement.textContent = "Not yet created";
        }

        if (pensionOption) {
            pensionOption.disabled = false;
        }

        if (contributionList) {
            showTableMessage(
                contributionList,
                "Open a Pension account to view contributions.",
                5
            );
        }

        if (withdrawalList) {
            showTableMessage(
                withdrawalList,
                "No Pension withdrawal requests available.",
                4
            );
        }

        if (typeof updateDepositDestinationUI === "function") {
            updateDepositDestinationUI();
        }

        return {
            account: null,
            contributions: [],
            withdrawals: [],
            request_enabled: false
        };
    }


    /* =====================================
       SHOW EXISTING ACCOUNT
    ===================================== */

    if (pensionAccountContent) {
        pensionAccountContent.hidden = false;
    }

    if (openingPanel) {
        openingPanel.hidden = true;
    }

    if (openingButton) {
        openingButton.disabled = true;
    }


    /* =====================================
       VALIDATE MAIN ACCOUNT BALANCE
    ===================================== */

    const pensionBalance =
        Number(account.balance ?? 0);

    if (
        !Number.isFinite(pensionBalance) ||
        pensionBalance < 0
    ) {
        throw new Error(
            "The Pension account balance is invalid."
        );
    }

   if (pensionPageBalanceElement) {
       pensionPageBalanceElement.textContent =
          formatMoney(pensionBalance);
   }

    /* =====================================
       VERIFY MEMBER CLASSIFICATION
    ===================================== */

    const accountStatus =
        String(account.status || "")
            .trim()
            .toLowerCase();

    const memberSector =
        String(account.member_sector || "")
            .trim()
            .toLowerCase();

    const mandatoryStatus =
        String(account.mandatory_scheme_status || "")
            .trim()
            .toLowerCase();

    const classificationVerified =
        Boolean(account.classification_verified_at);

    const validClassification =
        (
            memberSector === "formal" &&
            mandatoryStatus === "covered"
        ) ||
        (
            memberSector === "informal" &&
            mandatoryStatus === "not_covered"
        );

    const pensionReady = Boolean(
        accountStatus === "operational" &&
        classificationVerified &&
        validClassification
    );

    memberPensionRequestEnabled = pensionReady;


    /* =====================================
       DISPLAY MAIN ACCOUNT INFORMATION
    ===================================== */

    if (balanceElement) {
        balanceElement.textContent =
            formatMoney(pensionBalance);
    }

    if (dashboardBalance) {
        dashboardBalance.textContent =
            formatMoney(pensionBalance);
    }

    if (accountNumberElement) {
        accountNumberElement.textContent =
            account.account_number || "Not yet assigned";
    }

    if (accountStatusElement) {
        accountStatusElement.textContent =
            accountStatus.toUpperCase();
    }

    const sectorLabels = {
        formal: "Formal sector",
        informal: "Informal sector"
    };

    const mandatoryLabels = {
        covered: "Covered",
        not_covered: "Not covered",
        unverified: "Unverified"
    };

    if (sectorElement) {
        sectorElement.textContent =
            sectorLabels[memberSector] || "Not yet classified";
    }

    if (classificationElement) {

        if (!classificationVerified) {

            classificationElement.textContent =
                "Pending administrator verification";

        } else {

            classificationElement.textContent =
                (sectorLabels[memberSector] || "Unknown sector") +
                " — Mandatory scheme: " +
                (mandatoryLabels[mandatoryStatus] || "Unverified");

        }
    }

    if (pensionOption) {
        pensionOption.disabled = false;
    }


    /* =====================================
       LOAD MATURITY SUMMARY
       MAIN ACCOUNT ONLY
    ===================================== */

    const {
        data: maturityResponse,
        error: maturityError
    } = await nexusSupabase.rpc(
        "get_my_nexus_pension_test_maturity_summary"
    );

    if (maturityError) {

        console.error(
            "Pension maturity summary error:",
            maturityError
        );

        throw maturityError;
    }

    const maturity =
        maturityResponse?.maturity ||
        maturityResponse ||
        {};

    const totalContributed =
        Number(maturity.total_contributed ?? 0);

    const totalWithdrawn =
        Number(maturity.total_withdrawn ?? 0);

    const maturedRemaining =
        Number(maturity.matured_remaining ?? 0);

    const unmaturedRemaining =
        Number(maturity.unmatured_remaining ?? 0);

    const maturedContributionCount =
        Number(maturity.matured_contribution_count ?? 0);

    const unmaturedContributionCount =
        Number(maturity.unmatured_contribution_count ?? 0);

    const maturityValues = [
        totalContributed,
        totalWithdrawn,
        maturedRemaining,
        unmaturedRemaining,
        maturedContributionCount,
        unmaturedContributionCount
    ];

    if (
        maturityValues.some(value =>
            !Number.isFinite(value) || value < 0
        )
    ) {
        throw new Error(
            "The Pension maturity information returned invalid values."
        );
    }


    /* =====================================
       DISPLAY MATURITY SUMMARY
    ===================================== */

    if (contributionTotalElement) {
        contributionTotalElement.textContent =
            formatMoney(totalContributed);
    }

    if (maturedBalanceElement) {
        maturedBalanceElement.textContent =
            formatMoney(maturedRemaining);
    }

    if (unmaturedBalanceElement) {
        unmaturedBalanceElement.textContent =
            formatMoney(unmaturedRemaining);
    }

    if (availableMaturedElement) {
        availableMaturedElement.textContent =
            formatMoney(maturedRemaining);
    }

    if (maturedCountElement) {
        maturedCountElement.textContent =
            maturedContributionCount.toLocaleString("en-GH");
    }

    if (unmaturedCountElement) {
        unmaturedCountElement.textContent =
            unmaturedContributionCount.toLocaleString("en-GH");
    }


    
/* =====================================
   LOAD ACTUAL PENSION CONTRIBUTIONS
   USING SECURE MATURITY HISTORY RPC
   NOT CONTRIBUTION REQUESTS
===================================== */

const {
    data: contributionHistory,
    error: contributionError
} = await nexusSupabase.rpc(
    "get_my_nexus_pension_test_contribution_history"
);


if (contributionError) {

    console.error(
        "Pension contribution history error:",
        contributionError
    );

    throw contributionError;
}

if (
    !contributionHistory ||
    contributionHistory.success !== true
) {
    throw new Error(
        contributionHistory?.message ||
        "Unable to load Pension contribution history."
    );
}

const contributions =
    Array.isArray(contributionHistory.contributions)
        ? contributionHistory.contributions
        : [];

const postedContributions =
    contributions.filter(contribution =>
        String(contribution.status || "").toLowerCase() === "posted"
    );


/* =====================================
   DISPLAY CONTRIBUTION COUNT
===================================== */

if (contributionCountElement) {

    contributionCountElement.textContent =
        postedContributions.length.toLocaleString("en-GH");
}

const historyTotalElement =
    getElement("pensionHistoryTotal");

if (historyTotalElement) {

    historyTotalElement.textContent =
        postedContributions.length.toLocaleString("en-GH");
}


/* =====================================
   DISPLAY LAST SUCCESSFUL CONTRIBUTION
===================================== */

if (lastContributionElement) {

    const latestContribution =
        postedContributions[0];

    lastContributionElement.textContent =
        latestContribution
            ? formatPensionDate(
                latestContribution.date_credited
            )
            : "No successful contribution yet";
}


/* =====================================
   DISPLAY CONTRIBUTION HISTORY
   TABLE: 5 COLUMNS

   1. Reference
   2. Date Credited
   3. Amount
   4. Maturity Date
   5. Status
===================================== */

if (contributionList) {

    contributionList.replaceChildren();

    if (postedContributions.length === 0) {

        showTableMessage(
            contributionList,
            "No successful Pension contributions yet.",
            5
        );

    } else {

        postedContributions.forEach(contribution => {

            const row = document.createElement("tr");

            const reference =
                contribution.reference ||
                "Reference unavailable";

            const dateCredited =
                contribution.date_credited
                    ? formatPensionDate(
                        contribution.date_credited
                    )
                    : "Date unavailable";

            const amount =
                formatMoney(
                    Number(contribution.amount) || 0
                );

            const maturityDate =
                contribution.maturity_date
                    ? formatPensionDate(
                        contribution.maturity_date
                    )
                    : "Not available";

            const maturityStatus =
                String(
                    contribution.maturity_status || ""
                ).trim().toLowerCase();

            let statusLabel = "Status unavailable";

            if (maturityStatus === "matured") {

                statusLabel = "Matured";

            } else if (
                maturityStatus === "not_yet_matured"
            ) {

                statusLabel = "Not Yet Matured";
            }


            // 1. Reference
            addTableCell(
                row,
                reference
            );

            // 2. Date Credited
            addTableCell(
                row,
                dateCredited
            );

            // 3. Amount
            addTableCell(
                row,
                amount
            );

            // 4. Maturity Date
            addTableCell(
                row,
                maturityDate
            );

            // 5. Maturity Status
            addTableCell(
                row,
                statusLabel
            );

            contributionList.appendChild(row);
        });
    }
}


/* =====================================
   END OF PENSION CONTRIBUTION HISTORY
===================================== */



    /* =====================================
       LOAD MAIN PENSION WITHDRAWAL REQUESTS
       SUBACCOUNT_ID IS NOT USED
    ===================================== */

    const {
        data: withdrawalRecords,
        error: withdrawalError
    } = await nexusSupabase
        .from("nexus_pension_benefit_requests")
        .select(`
            id,
            request_type,
            requested_amount,
            currency,
            reason,
            status,
            eligibility_review,
            created_at,
            reviewed_at,
            review_notes
        `)
        .eq("account_id", account.id)
        .eq("user_id", user.id)
        .eq("request_type", "pension_account_withdrawal")
        .order("created_at", {
            ascending: false
        })
        .limit(100);


    if (withdrawalError) {

        console.error(
            "Pension withdrawal history error:",
            withdrawalError
        );

        throw withdrawalError;
    }

    const withdrawals =
        Array.isArray(withdrawalRecords)
            ? withdrawalRecords
            : [];


    /* =====================================
       DISPLAY WITHDRAWAL HISTORY
       TABLE: 4 COLUMNS
    ===================================== */

    if (withdrawalList) {

        withdrawalList.replaceChildren();

        if (withdrawals.length === 0) {

            showTableMessage(
                withdrawalList,
                "No Pension withdrawal requests yet.",
                4
            );

        } else {

            withdrawals.forEach(request => {

                const row = document.createElement("tr");

                const cleanStatus =
                    String(request.status || "submitted")
                        .trim()
                        .toLowerCase();

                const statusLabel =
                    cleanStatus
                        .replace(/[_-]+/g, " ")
                        .replace(/\b\w/g, character =>
                            character.toUpperCase()
                        );

                addTableCell(
                    row,
                    formatPensionDate(request.created_at)
                );

                addTableCell(
                    row,
                    formatMoney(Number(request.requested_amount) || 0)
                );

                addTableCell(row, statusLabel);

                addTableCell(
                    row,
                    request.reason || "No reason provided"
                );

                withdrawalList.appendChild(row);
            });
        }
    }


    /* =====================================
       UPDATE DEPOSIT DESTINATION DISPLAY
    ===================================== */

    if (typeof updateDepositDestinationUI === "function") {
        updateDepositDestinationUI();
    }


    /* =====================================
       RETURN LOADED PENSION INFORMATION
    ===================================== */

    return {
        account,
        contributions,
        withdrawals,
        maturity,
        request_enabled: pensionReady
    };

}








/* =========================================
   16B. CREATE MEMBER PENSION ACCOUNT
   EXISTING NEXUS LOGIN
   SIMULATION ONLY
========================================= */

const openPensionAccountButton =
    getElement("openPensionAccountButton");

const pensionAccountOpeningPanel =
    getElement("pensionAccountOpeningPanel");

const pensionAccountOpeningMessage =
    getElement("pensionAccountOpeningMessage");


if (openPensionAccountButton) {

    openPensionAccountButton.addEventListener(
        "click",
        async function() {

            if (openPensionAccountButton.disabled) {
                return;
            }

            openPensionAccountButton.disabled = true;

            openPensionAccountButton.textContent =
                "Creating Pension Account...";

            if (pensionAccountOpeningMessage) {

                pensionAccountOpeningMessage.textContent =
                    "Please wait while we create your Pension account.";

            }

            try {

                /* GET EXISTING AUTHENTICATED MEMBER */

                const {
                    data: authData,
                    error: authError
                } = await nexusSupabase.auth.getUser();

                if (authError) {
                    throw authError;
                }

                if (!authData?.user?.id) {

                    throw new Error(
                        "Your session has expired. Please log in again."
                    );

                }


                /* CREATE PENSION ACCOUNT USING EXISTING LOGIN */

                const {
                    data,
                    error
                } = await nexusSupabase.rpc(
                    "open_nexus_pension_account"
                );

                if (error) {
                    throw error;
                }

                if (!data || data.success !== true) {

                    throw new Error(
                        data?.message ||
                        "Your Pension account could not be created."
                    );

                }


                /* REFRESH MEMBER PENSION INFORMATION */

                await loadMemberPension(authData.user);


                /* DISPLAY CONFIRMATION */

                const successMessage =
                    data.message ||
                    "Your Pension account has been created and is awaiting administrator activation.";

                if (pensionAccountOpeningMessage) {

                    pensionAccountOpeningMessage.textContent =
                        successMessage;

                }

                showMessage(successMessage);


            } catch (error) {

                console.error(
                    "Pension account creation error:",
                    error
                );

                if (pensionAccountOpeningMessage) {

                    pensionAccountOpeningMessage.textContent =
                        error.message ||
                        "Unable to create your Pension account.";

                }

                showMessage(
                    error.message ||
                    "Unable to create your Pension account. Please try again."
                );

            } finally {

                if (openPensionAccountButton) {

                    const accountNumber =
                        getElement("pensionAccountNumber")
                            ?.textContent?.trim();

                    const accountExists =
                        Boolean(
                            accountNumber &&
                            accountNumber !== "Not yet created" &&
                            accountNumber !== "Not yet assigned" &&
                            accountNumber !== "Loading..."
                        );

                    if (accountExists) {

                        openPensionAccountButton.disabled = true;

                        if (pensionAccountOpeningPanel) {
                            pensionAccountOpeningPanel.hidden = true;
                        }

                    } else {

                        openPensionAccountButton.disabled = false;

                    }

                    openPensionAccountButton.textContent =
                        "Create Pension Account";

                }

            }

        }
    );

}



   
   



/* =========================================
   17. LOAD MEMBER DASHBOARD DATA
========================================= */

async function loadDashboard(user) {

    if (!user?.id) return false;

    try {

        const {
            data: isActiveMember,
            error: accessError
        } = await nexusSupabase.rpc(
            "is_active_nexus_member"
        );

        if (accessError) {
            throw accessError;
        }
       
       
       if (isActiveMember !== true) {
          
          // Check whether this is a suspended ordinary member.
          const {
             data: profileStatus,
             error: profileStatusError
          } = await nexusSupabase
             .from("profiles")
             .select("status")
             .eq("id", user.id)
             .maybeSingle();
          
          if (profileStatusError) {
             throw profileStatusError;
          }
          
          const status = String(
             profileStatus?.status || ""
          ).toLowerCase();
          
          if (status === "suspended") {
             
             showSupportRecoveryView();
             
             showMessage(
                "Your member account is suspended. " +
                "You can still contact NEXUS support through this page."
             );
          
          } else {
             
             // Staff and other non-member accounts must not
             // enter the ordinary member dashboard.
             // Show the public website without the staff warning.
             
             showPublicHome();
          }
          
          return false;
       }



        await loadMemberProfile(user);

        showMemberDashboard();

        initializeNexusSupport();
        initializeNexusNotifications();


        const dashboardTasks = [

            {
                name: "Member wallet",
                run: () => loadMemberWallet(user)
            },

            {
                name: "Member transactions",
                run: () => loadMemberTransactions(user)
            },

            {
                name: "Pending withdrawals",
                run: () => loadPendingWithdrawals(user)
            },

            {
                name: "Member pension",
                run: () => loadMemberPension(user)
            },

            {
                name: "Notifications",
                run: () => loadNexusNotifications(user)
            },

            {
                name: "Customer support",
                run: () => refreshNexusSupport()
            }

        ];


        const results = await Promise.allSettled(
            dashboardTasks.map(async task => {

                try {

                    await task.run();

                    console.log(
                        task.name + " loaded successfully."
                    );

                } catch (error) {

                    console.error(
                        task.name + " loading error:",
                        error
                    );

                    throw error;
                }

            })
        );


        const failedTasks = results
            .map((result, index) => ({
                result,
                name: dashboardTasks[index].name
            }))
            .filter(item =>
                item.result.status === "rejected"
            );


        if (failedTasks.length > 0) {

            console.error(
                "Some dashboard sections failed:",
                failedTasks
            );

            showMessage(
                "Your dashboard has loaded, but some sections could not be updated. " +
                "Please refresh the affected sections."
            );

        }


        console.log(
            "NEXUS member dashboard initialization completed."
        );

        return true;

    } catch (error) {

        console.error(
            "Member dashboard authorization/loading error:",
            error
        );

        showPublicHome();

        showMessage(
            error.message ||
            "Unable to verify your member account access. Please contact support."
        );

        return false;
    }

}





/* =========================================
   18. REGISTRATION
========================================= */

if (registrationForm) {

    registrationForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const fullName = getElement("registerName")?.value.trim();
        const email = getElement("registerEmail")?.value.trim();
        const phone = getElement("registerPhone")?.value.trim();
        const password = getElement("registerPassword")?.value;
        const confirmPassword = getElement("confirmPassword")?.value;

        if (!fullName || !email || !phone || !password || !confirmPassword) {
            showMessage("Please complete all registration fields.");
            return;
        }

        if (password.length < 8) {
            showMessage("Your password must contain at least 8 characters.");
            return;
        }

        if (password !== confirmPassword) {
            showMessage("Your passwords do not match.");
            return;
        }

        const submitButton = registrationForm.querySelector(
            'button[type="submit"], input[type="submit"]'
        );

        if (submitButton) submitButton.disabled = true;

        try {

            const { data, error } = await nexusSupabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name: fullName,
                        phone: phone,
                        status: "Active"
                    }
                }
            });

            if (error) throw error;

            if (data.session && data.user) {

                showMessage("Your account has been created successfully!");

                await loadDashboard(data.user);

            } else {

                showMessage(
                    "Registration submitted successfully. Please check your email to confirm your account, then return to log in."
                );

                showLogin();
            }

        } catch (error) {

            console.error("Registration error:", error);

            showMessage(
                error.message || "Registration failed. Please try again."
            );

        } finally {

            if (submitButton) submitButton.disabled = false;
        }
    });
}


/* =========================================
   19. MEMBER LOGIN
========================================= */

if (loginForm) {

    loginForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const email = getElement("loginEmail")?.value.trim();
        const password = getElement("loginPassword")?.value;

        if (!email || !password) {
            showMessage("Enter your email and password.");
            return;
        }

        const submitButton = loginForm.querySelector(
            'button[type="submit"], input[type="submit"]'
        );

        if (submitButton) submitButton.disabled = true;

        try {

            const { data, error } =
                await nexusSupabase.auth.signInWithPassword({
                    email,
                    password
                });

            if (error) throw error;

            await loadDashboard(data.user);

        } catch (error) {

            console.error("Login error:", error);

            showMessage(
                error.message || "Login failed. Check your details."
            );

        } finally {

            if (submitButton) submitButton.disabled = false;
        }
    });
}


/* =========================================
   20. FORGOT PASSWORD
========================================= */

if (forgotPasswordForm) {

    forgotPasswordForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const email = getElement("resetEmail")?.value.trim();

        if (!email) {
            showMessage("Enter your email address.");
            return;
        }

        try {

            const { error } =
                await nexusSupabase.auth.resetPasswordForEmail(email, {
                    redirectTo:
                        window.location.origin + "/reset-password.html"
                });

            if (error) throw error;

            showMessage(
                "If the address is registered, a password reset email will be sent. Please check your inbox."
            );

        } catch (error) {

            console.error("Password reset error:", error);

            showMessage(error.message || "Password reset failed.");
        }
    });
}

/* =========================================
   MEMBER PROFILE - CHANGE PASSWORD
   SUPABASE AUTHENTICATION
========================================= */

const memberPasswordChangeForm = document.getElementById(
    "memberPasswordChangeForm"
);

if (
    memberPasswordChangeForm &&
    memberPasswordChangeForm.dataset.initialized !== "true"
) {
    memberPasswordChangeForm.dataset.initialized = "true";

    memberPasswordChangeForm.addEventListener(
        "submit",
        async function(event) {

            event.preventDefault();

            const currentPassword = document.getElementById(
                "currentMemberPassword"
            )?.value;

            const newPassword = document.getElementById(
                "newMemberPassword"
            )?.value;

            const confirmPassword = document.getElementById(
                "confirmMemberPassword"
            )?.value;

            const submitButton = document.getElementById(
                "memberPasswordChangeButton"
            );

            const messageElement = document.getElementById(
                "memberPasswordChangeMessage"
            );

            function setPasswordMessage(message, success = false) {
                if (!messageElement) return;

                messageElement.textContent = message;
                messageElement.style.color = success
                    ? "#087443"
                    : "#b42318";
            }

            if (!currentPassword || !newPassword || !confirmPassword) {
                setPasswordMessage(
                    "Please complete all password fields."
                );
                return;
            }

            if (newPassword.length < 8) {
                setPasswordMessage(
                    "Your new password must contain at least 8 characters."
                );
                return;
            }

            if (newPassword !== confirmPassword) {
                setPasswordMessage(
                    "Your new password and confirmation do not match."
                );
                return;
            }

            if (currentPassword === newPassword) {
                setPasswordMessage(
                    "Your new password must be different from your current password."
                );
                return;
            }

            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Updating Password...";
            }

            setPasswordMessage("Verifying your current password...", true);

            try {

                /* GET THE AUTHENTICATED MEMBER */

                const {
                    data: userData,
                    error: userError
                } = await nexusSupabase.auth.getUser();

                if (userError) {
                    throw userError;
                }

                const currentUser = userData?.user;

                if (!currentUser?.email) {
                    throw new Error(
                        "Your authenticated account could not be verified. Please log in again."
                    );
                }

                /* VERIFY THE CURRENT PASSWORD */

                const {
                    error: verificationError
                } = await nexusSupabase.auth.signInWithPassword({
                    email: currentUser.email,
                    password: currentPassword
                });

                if (verificationError) {
                    throw new Error(
                        "Your current password is incorrect."
                    );
                }

                /* UPDATE THE PASSWORD THROUGH SUPABASE AUTH */

                const {
                    error: updateError
                } = await nexusSupabase.auth.updateUser({
                    password: newPassword
                });

                if (updateError) {
                    throw updateError;
                }

                /* CLEAR THE FORM */

                memberPasswordChangeForm.reset();

                setPasswordMessage(
                    "Your password has been updated successfully.",
                    true
                );

                console.log(
                    "NEXUS: Member password updated successfully."
                );

            } catch (error) {

                console.error(
                    "NEXUS password update error:",
                    error
                );

                setPasswordMessage(
                    error.message ||
                    "Unable to update your password. Please try again."
                );

            } finally {

                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent = "Update Password";
                }

            }

        }
    );
}

/* =========================================
   21. NAVIGATION LINKS
========================================= */

document.addEventListener("click", function(event) {

    const loginLink = event.target.closest('a[href="#login"]');

    const registerLink = event.target.closest('a[href="#register"]');

    const forgotLink = event.target.closest('a[href="#forgotPassword"]');


    if (loginLink) {

        event.preventDefault();

        showLogin();

        return;
    }


    if (registerLink) {

        event.preventDefault();

        showRegistration();

        return;
    }


    if (forgotLink) {

        event.preventDefault();

        showForgotPassword();

        return;
    }


    const dashboardLink = event.target.closest(
        '#memberDashboard a[data-screen]'
    );

    if (!dashboardLink) return;


    const selectedView = dashboardLink.dataset.screen;

    if (selectedView) {

        event.preventDefault();

        setMobileDashboardView(selectedView);

    }

});



/* =========================================
   22. BACK TO HOME
========================================= */

function returnToHome() {
    showPublicHome();
}

window.showPublicHome = showPublicHome;
window.showLogin = showLogin;
window.showRegistration = showRegistration;
window.showForgotPassword = showForgotPassword;
window.returnToHome = returnToHome;



/* =========================================
   23. MEMBER LOGOUT
   CONNECTED TO SUPABASE AUTHENTICATION
========================================= */

const memberLogoutButton = getElement("memberLogoutButton");

let memberLogoutInProgress = false;


async function logoutMember() {

    // Prevent multiple logout requests.
    if (memberLogoutInProgress) return;

    memberLogoutInProgress = true;

    const button = getElement("memberLogoutButton");

    const label = button
        ? button.querySelector("span:last-child")
        : null;

    const originalLabel = label
        ? label.textContent
        : "Logout";

    // Update the button while logout is processing.
    if (button) {

        button.disabled = true;

        button.setAttribute("aria-busy", "true");

        if (label) {
            label.textContent = "Logging out...";
        }
    }

    try {

        // End the authenticated Supabase session.
        const { error } = await nexusSupabase.auth.signOut();

        if (error) {
            throw error;
        }

        // Close any open notification menu.
        closeNexusNotificationMenu();

        // Return the member to the public homepage.
        showPublicHome();

        showMessage("You have been logged out successfully.");

    } catch (error) {

        console.error("Member logout error:", error);

        showMessage(
            error.message ||
            "Logout failed. Please try again."
        );

    } finally {

        memberLogoutInProgress = false;

        if (button) {

            button.disabled = false;

            button.removeAttribute("aria-busy");

            if (label) {
                label.textContent = originalLabel;
            }
        }
    }
}


// Connect the visible dashboard Logout button.
if (memberLogoutButton) {

    memberLogoutButton.addEventListener(
        "click",
        logoutMember
    );

} else {

    console.warn(
        "Member logout button was not found. Check the HTML ID: memberLogoutButton."
    );
}


// Keep the logout function available to other scripts.
window.logoutMember = logoutMember;



/* =========================================
   24. AUTHENTICATION STATE
========================================= */

nexusSupabase.auth.onAuthStateChange((event, session) => {

    if (event === "SIGNED_OUT") {

        closeNexusNotificationMenu();

        showPublicHome();

        return;
    }

    if (
        (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") &&
        session?.user
    ) {

        Promise.resolve().then(async () => {

            await loadDashboard(session.user);
           
            await handleNexusPaymentCallback();
           
            await handleNexusPensionPaymentCallback();

        });

    }

});


/* =========================================
   25. MEMBER TRANSACTION HISTORY
   FILTERING + STATEMENT EXPORTS
========================================= */

let memberTransactionsCache = [];
let memberStatementAccount = null;


/* =========================================
   TRANSACTION DISPLAY HELPERS
========================================= */


function getMemberTransactionReference(transaction) {

    if (transaction.is_pension_transaction) {
        return transaction.reference || "";
    }

    return transaction.type === "deposit"
        ? transaction.reference || ""
        : transaction.payout_reference || "";
}


function getMemberTransactionLabel(transaction) {

    if (transaction.is_pension_transaction) {

        const pensionLabels = {
            contribution: "Contribution",
            withdrawal: "Withdrawal"
        };

        const label =
            pensionLabels[transaction.pension_transaction_type] ||
            String(
                transaction.pension_transaction_type || "Transaction"
            ).replace(/_/g, " ");

        return "Pension Account - " + label;
    }

    const depositMethods = {
        mtn: "MTN Mobile Money",
        telecel: "Telecel Cash",
        at: "AT Money",
        mtn_momo: "MTN Mobile Money",
        telecel_cash: "Telecel Cash",
        at_money: "AT Money"
    };

    const withdrawalMethods = {
        mtn_momo: "MTN Mobile Money",
        telecel_cash: "Telecel Cash",
        at_money: "AT Money",
        bank: "Bank Account"
    };

    if (transaction.type === "deposit") {

        return "Deposit - " +
            (
                depositMethods[transaction.payment_method] ||
                transaction.payment_method ||
                "Unknown Method"
            );
    }

    return "Withdrawal - " +
        (
            withdrawalMethods[transaction.withdrawal_method] ||
            transaction.withdrawal_method ||
            "Unknown Method"
        );
}


function getMemberTransactionStatusLabel(status) {

    const statuses = {
        pending: "Pending Approval",
        processing: "Approved - Processing Payment",
        successful: "Successful",
        completed: "Payment Completed",
        posted: "Posted",
        simulation_processed: "Simulation Processed",
        failed: "Failed",
        rejected: "Rejected",
        reversed: "Reversed"
    };

    return statuses[status] || status || "Unknown";
}




/* =========================================
   DATE FILTER HELPERS
========================================= */

function getStatementDateRange() {

    const preset = getElement("statementDatePreset")?.value || "all";

    const now = new Date();

    let startDate = null;
    let endDate = null;

    const today = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );

    if (preset === "today") {

        startDate = today;
        endDate = new Date(today);

        endDate.setDate(endDate.getDate() + 1);

    } else if (preset === "yesterday") {

        startDate = new Date(today);
        startDate.setDate(startDate.getDate() - 1);

        endDate = new Date(today);

    } else if (preset === "last7") {

        startDate = new Date(today);
        startDate.setDate(startDate.getDate() - 6);

        endDate = new Date(today);
        endDate.setDate(endDate.getDate() + 1);

    } else if (preset === "last30") {

        startDate = new Date(today);
        startDate.setDate(startDate.getDate() - 29);

        endDate = new Date(today);
        endDate.setDate(endDate.getDate() + 1);

    } else if (preset === "custom") {

        const startValue =
            getElement("statementStartDate")?.value;

        const endValue =
            getElement("statementEndDate")?.value;

        if (!startValue || !endValue) {

            return {
                valid: false,
                message: "Please select both custom dates."
            };
        }

        const startParts = startValue.split("-").map(Number);
        const endParts = endValue.split("-").map(Number);

        startDate = new Date(
            startParts[0],
            startParts[1] - 1,
            startParts[2]
        );

        endDate = new Date(
            endParts[0],
            endParts[1] - 1,
            endParts[2]
        );

       if (
            Number.isNaN(startDate.getTime()) ||
            Number.isNaN(endDate.getTime()) ||
            endDate < startDate
        ) {

            return {
                valid: false,
                message: "Please enter a valid date range."
            };
        }

        endDate.setDate(endDate.getDate() + 1);
    }

    return {
        valid: true,
        startDate,
        endDate
    };
}

/* =========================================
   APPLY MEMBER STATEMENT FILTERS
========================================= */

function getFilteredMemberTransactions() {

    const typeButton = document.querySelector(
        "#transactionFilters button.active"
    );

    const selectedType =
        typeButton?.dataset.filter || "all";

    const selectedStatus =
        getElement("statementStatus")?.value || "all";

    const searchReference =
        (
            getElement("statementReferenceSearch")?.value || ""
        ).trim().toLowerCase();

    const dateRange = getStatementDateRange();

    if (!dateRange.valid) {

        return {
            valid: false,
            message: dateRange.message,
            transactions: []
        };
    }

    const transactions = memberTransactionsCache.filter(
        transaction => {

            if (
                selectedType !== "all" &&
                transaction.type !== selectedType
            ) {
                return false;
            }

            if (
                selectedStatus !== "all" &&
                transaction.status !== selectedStatus
            ) {
                return false;
            }

            const transactionDate = new Date(
                transaction.created_at
            );

            if (
                dateRange.startDate &&
                transactionDate < dateRange.startDate
            ) {
                return false;
            }

            if (
                dateRange.endDate &&
                transactionDate >= dateRange.endDate
            ) {
                return false;
            }

            if (searchReference) {

                const reference =
                    getMemberTransactionReference(transaction)
                        .toLowerCase();

                if (!reference.includes(searchReference)) {
                    return false;
                }
            }

            return true;
        }
    );

    return {
        valid: true,
        message: "",
        transactions
    };
}

/* =========================================
   MEMBER STATEMENT TOTALS
========================================= */

function calculateMemberStatementTotals(transactions) {

    let totalDeposits = 0;
    let totalWithdrawals = 0;

    transactions.forEach(transaction => {

        const amount = Number(transaction.amount) || 0;

        if (
            transaction.type === "deposit" &&
            ["successful", "completed"].includes(transaction.status)
        ) {

            totalDeposits += amount;
        }

        /*
         * Count a withdrawal as a wallet debit only when:
         * 1. The wallet was actually debited.
         * 2. The wallet amount has not been restored.
         */

        if (
            transaction.type === "withdrawal" &&
            transaction.wallet_debited === true &&
            transaction.wallet_restored !== true
        ) {

            totalWithdrawals += amount;
        }
    });

    return {
        totalDeposits,
        totalWithdrawals,
        transactionCount: transactions.length
    };
}


/* =========================================
   RENDER MEMBER TRANSACTION TABLE
========================================= */

function renderMemberTransactions() {

    const transactionList = getElement("transactionList");

    if (!transactionList) return;

    const result = getFilteredMemberTransactions();

    transactionList.innerHTML = "";

    if (!result.valid) {

        transactionList.innerHTML = `
            <tr>
                <td colspan="6">
                    ${escapeStatementHTML(result.message)}
                </td>
            </tr>
        `;

        updateMemberStatementSummary([]);

        const message = getElement("statementFilterMessage");

        if (message) {
            message.textContent = result.message;
        }

        return;
    }

    const transactions = result.transactions;

    updateMemberStatementSummary(transactions);

    const message = getElement("statementFilterMessage");

    if (message) {
        message.textContent =
            transactions.length +
            " matching transaction(s) found.";
    }

    if (transactions.length === 0) {

        transactionList.innerHTML = `
            <tr>
                <td colspan="6">
                    No matching transactions available.
                </td>
            </tr>
        `;

        return;
    }

    transactions.forEach(transaction => {

        const row = document.createElement("tr");

        row.dataset.transactionType = transaction.type;

        const transactionCell = document.createElement("td");
        const referenceCell = document.createElement("td");
        const dateCell = document.createElement("td");
        const amountCell = document.createElement("td");
        const statusCell = document.createElement("td");
        const receiptCell = document.createElement("td");

        transactionCell.textContent =
            getMemberTransactionLabel(transaction);

        referenceCell.textContent =
            getMemberTransactionReference(transaction) || "—";

        dateCell.textContent = new Date(
            transaction.created_at
        ).toLocaleString("en-GH", {
            dateStyle: "medium",
            timeStyle: "short"
        });

        const amount = Number(transaction.amount) || 0;

        amountCell.textContent =
            (transaction.type === "deposit" ? "+ " : "- ") +
            formatMoney(amount);

        statusCell.textContent =
            getMemberTransactionStatusLabel(transaction.status);

        const safeStatus = String(
            transaction.status || "unknown"
        ).toLowerCase().replace(/[^a-z0-9_-]/g, "");

        statusCell.className =
            "transaction-status status-" + safeStatus;

        const receiptButton = document.createElement("button");

        receiptButton.type = "button";
        receiptButton.textContent = "View Receipt";
        receiptButton.className = "view-receipt-button";

        const canViewReceipt =
           !transaction.is_pension_transaction &&
           (
              transaction.type === "deposit"
              ? transaction.status === "successful"
              : transaction.status === "completed"
           );

        receiptButton.disabled = !canViewReceipt;

        if (canViewReceipt) {

            receiptButton.addEventListener("click", function() {

                generateTransactionReceipt(transaction);

            });

        } else {

            receiptButton.textContent = "Unavailable";
        }

        receiptCell.appendChild(receiptButton);

        row.appendChild(transactionCell);
        row.appendChild(referenceCell);
        row.appendChild(dateCell);
        row.appendChild(amountCell);
        row.appendChild(statusCell);
        row.appendChild(receiptCell);

        transactionList.appendChild(row);
    });
}

/* =========================================
   UPDATE MEMBER STATEMENT SUMMARY
========================================= */

function updateMemberStatementSummary(transactions) {

    const totals =
        calculateMemberStatementTotals(transactions);

    const depositsElement =
        getElement("statementTotalDeposits");

    const withdrawalsElement =
        getElement("statementTotalWithdrawals");

    const countElement =
        getElement("statementTransactionCount");

    if (depositsElement) {

        depositsElement.textContent =
            formatMoney(totals.totalDeposits);
    }

    if (withdrawalsElement) {

        withdrawalsElement.textContent =
            formatMoney(totals.totalWithdrawals);
    }

    if (countElement) {

        countElement.textContent =
            totals.transactionCount.toLocaleString("en-GH");
    }
}


/* =========================================
   LOAD MEMBER TRANSACTIONS
========================================= */


async function loadMemberTransactions(user) {

    const transactionList = getElement("transactionList");

    if (!transactionList || !user) return;

    transactionList.innerHTML = `
        <tr>
            <td colspan="6">Loading transactions...</td>
        </tr>
    `;

    initializeTransactionFilters();

    try {

        /* =========================================
           1. LOAD SAVINGS DEPOSITS
        ========================================= */

        const { data: deposits, error: depositError } =
            await nexusSupabase
                .from("deposit_transactions")
                .select(`
                    id,
                    user_id,
                    amount,
                    payment_method,
                    status,
                    reference,
                    created_at
                `)
                .eq("user_id", user.id)
                .order("created_at", { ascending: false });

        if (depositError) throw depositError;


        /* =========================================
           2. LOAD SAVINGS WITHDRAWALS
        ========================================= */

        const { data: withdrawals, error: withdrawalError } =
            await nexusSupabase
                .from("withdrawal_requests")
                .select(`
                    id,
                    user_id,
                    amount,
                    withdrawal_method,
                    status,
                    payout_reference,
                    wallet_debited,
                    wallet_restored,
                    created_at
                `)
                .eq("user_id", user.id)
                .order("created_at", { ascending: false });

        if (withdrawalError) throw withdrawalError;


        /* =========================================
           3. LOAD POSTED PENSION TRANSACTIONS
        ========================================= */

        const {
            data: pensionTransactions,
            error: pensionError
        } = await nexusSupabase
            .from("nexus_pension_transactions")
            .select(`
                id,
                account_id,
                member_user_id,
                contribution_id,
                transaction_type,
                direction,
                amount,
                balance_before,
                balance_after,
                currency,
                reference,
                description,
                metadata,
                created_at
            `)
            .eq("member_user_id", user.id)
            .order("created_at", { ascending: false });

        if (pensionError) throw pensionError;


        /* =========================================
           4. COMBINE ALL TRANSACTIONS
        ========================================= */

        const savingsDeposits =
            (deposits || []).map(item => ({
                ...item,
                type: "deposit",
                is_pension_transaction: false
            }));

        const savingsWithdrawals =
            (withdrawals || []).map(item => ({
                ...item,
                type: "withdrawal",
                is_pension_transaction: false
            }));

        const pensionLedgerTransactions =
            (pensionTransactions || []).map(item => ({

                ...item,

                user_id: item.member_user_id,

                type:
                    item.direction === "credit"
                        ? "deposit"
                        : "withdrawal",

                account_type: "Pension Account",

                is_pension_transaction: true,

                pension_transaction_type:
                    item.transaction_type,

                status:
                    item.metadata?.simulation_only === true &&
                    item.direction === "debit"
                        ? "simulation_processed"
                        : "posted"

            }));


        /* =========================================
           5. UPDATE SHARED TRANSACTION CACHE
        ========================================= */

        memberTransactionsCache = [

            ...savingsDeposits,

            ...savingsWithdrawals,

            ...pensionLedgerTransactions

        ];

        memberTransactionsCache.sort((a, b) => {

            const dateA = new Date(a.created_at || 0).getTime();
            const dateB = new Date(b.created_at || 0).getTime();

            return dateB - dateA;
        });


        /* =========================================
           6. RENDER TRANSACTION TABLE
        ========================================= */

        renderMemberTransactions();

    } catch (error) {

        console.error(
            "Transaction loading error:",
            error
        );

        memberTransactionsCache = [];

        transactionList.innerHTML = `
            <tr>
                <td colspan="6">
                    Unable to load transactions. Please refresh.
                </td>
            </tr>
        `;

        updateMemberStatementSummary([]);

        const message =
            getElement("statementFilterMessage");

        if (message) {

            message.textContent =
                "Unable to load your transaction statement.";
        }
    }
}


/* =========================================
   26. LOAD PENDING WITHDRAWALS
========================================= */

async function loadPendingWithdrawals(user) {

    const list = getElement("pendingWithdrawalList");
    const totalDisplay = getElement("pendingWithdrawalTotal");
    const pendingCard = getElement("walletPendingWithdrawals");

    if (!user) return;

    if (list) {
        list.innerHTML = `
            <tr>
                <td colspan="4">Loading withdrawal requests...</td>
            </tr>
        `;
    }

    if (totalDisplay) {
        totalDisplay.textContent = formatMoney(0);
    }

    if (pendingCard) {
        pendingCard.textContent = formatMoney(0);
    }

    try {

        const { data, error } = await nexusSupabase
            .from("withdrawal_requests")
            .select("id, amount, withdrawal_method, status, created_at")
            .eq("user_id", user.id)
            .in("status", ["pending", "processing"])
            .order("created_at", { ascending: false });

        if (error) throw error;

        const requests = data || [];

        const reservedTotal = requests.reduce(
            (total, request) => {
                return total + (Number(request.amount) || 0);
            },
            0
        );

        if (totalDisplay) {
            totalDisplay.textContent = formatMoney(reservedTotal);
        }

        if (pendingCard) {
            pendingCard.textContent = formatMoney(reservedTotal);
        }

        if (!list) return;

        if (requests.length === 0) {

            list.innerHTML = `
                <tr>
                    <td colspan="4">
                        You have no pending withdrawal requests.
                    </td>
                </tr>
            `;

            return;
        }

        const methodLabels = {
            mtn_momo: "MTN Mobile Money",
            telecel_cash: "Telecel Cash",
            at_money: "AT Money",
            bank: "Bank Account"
        };

        const statusLabels = {
            pending: "Pending Approval",
            processing: "Approved - Processing Payment"
        };

        list.innerHTML = "";

        requests.forEach(request => {

            const row = document.createElement("tr");

            const amountCell = document.createElement("td");
            const methodCell = document.createElement("td");
            const dateCell = document.createElement("td");
            const statusCell = document.createElement("td");

            amountCell.textContent = formatMoney(
                request.amount
            );

            methodCell.textContent =
                methodLabels[request.withdrawal_method] ||
                request.withdrawal_method ||
                "Not specified";

            dateCell.textContent = request.created_at
                ? new Date(request.created_at).toLocaleString("en-GH")
                : "Date unavailable";

            statusCell.textContent =
                statusLabels[request.status] ||
                request.status;

            statusCell.className =
                "transaction-status status-" + request.status;

            row.appendChild(amountCell);
            row.appendChild(methodCell);
            row.appendChild(dateCell);
            row.appendChild(statusCell);

            list.appendChild(row);

        });

    } catch (error) {

        console.error("Pending withdrawals error:", error);

        if (list) {
            list.innerHTML = `
                <tr>
                    <td colspan="4">
                        Unable to load withdrawal requests.
                    </td>
                </tr>
            `;
        }

        throw error;
    }
}



/* =========================================
   NEXUS WEALTH PARTNERS
   FOCUSED WALLET ACTION CONTROLLER

   DEPOSIT / WITHDRAWAL
========================================= */

(function () {
    "use strict";

    const dashboard = document.getElementById(
        "memberDashboard"
    );

    const quickActions = document.querySelector(
        ".nexus-quick-actions"
    );

    const walletCard = document.getElementById(
        "walletActionsCard"
    );

    const depositPanel = document.getElementById(
        "depositFunds"
    );

    const withdrawPanel = document.getElementById(
        "withdrawFunds"
    );

    const depositTab = document.getElementById(
        "depositTabButton"
    );

    const withdrawTab = document.getElementById(
        "withdrawTabButton"
    );

    if (
        !dashboard ||
        !quickActions ||
        !walletCard ||
        !depositPanel ||
        !withdrawPanel ||
        !depositTab ||
        !withdrawTab
    ) {
        console.error(
            "NEXUS: Wallet action controller could not initialize."
        );
        return;
    }

    /* =====================================
       CREATE BACK TO DASHBOARD BUTTON
    ===================================== */

    let backButton = document.getElementById(
        "walletActionBackButton"
    );

    if (!backButton) {

        backButton = document.createElement("button");

        backButton.type = "button";
        backButton.id = "walletActionBackButton";
        backButton.className = "wallet-action-back-button";

        backButton.innerHTML =
            '<span aria-hidden="true">&#8592;</span>' +
            '<span>Back to Dashboard</span>';

        walletCard.insertBefore(
            backButton,
            walletCard.firstChild
        );
    }

    /* =====================================
       SWITCH BETWEEN DEPOSIT AND WITHDRAWAL
    ===================================== */

    function activateWalletTab(action) {

        const showDeposit = action === "deposit";

        depositPanel.hidden = !showDeposit;
        withdrawPanel.hidden = showDeposit;

        depositTab.classList.toggle(
            "active",
            showDeposit
        );

        withdrawTab.classList.toggle(
            "active",
            !showDeposit
        );

        depositTab.setAttribute(
            "aria-selected",
            String(showDeposit)
        );

        withdrawTab.setAttribute(
            "aria-selected",
            String(!showDeposit)
        );
    }

    /* =====================================
       OPEN SELECTED WALLET ACTION ONLY
    ===================================== */

    function openWalletAction(action) {

        if (
            action !== "deposit" &&
            action !== "withdraw"
        ) {
            return;
        }

        activateWalletTab(action);

        dashboard.classList.add(
            "wallet-action-focus"
        );

        /*
         * Close any open notification menu.
         */

        const notificationMenu = document.getElementById(
            "notificationMenu"
        );

        const notificationButton = document.getElementById(
            "notificationButton"
        );

        if (notificationMenu) {
            notificationMenu.hidden = true;
        }

        if (notificationButton) {
            notificationButton.setAttribute(
                "aria-expanded",
                "false"
            );
        }

        /*
         * Start the selected action at the top.
         */

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

        backButton.focus({
            preventScroll: true
        });
    }

    /* =====================================
       RETURN TO NORMAL DASHBOARD
    ===================================== */

    function returnToDashboard() {

        dashboard.classList.remove(
            "wallet-action-focus"
        );

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    /* =====================================
       TOP QUICK ACTION BUTTONS
    ===================================== */

    quickActions.addEventListener(
        "click",
        function (event) {

            const button = event.target.closest(
                "[data-wallet-action]"
            );

            if (
                !button ||
                button.disabled
            ) {
                return;
            }

            const action = button.dataset.walletAction;

            if (
                action === "deposit" ||
                action === "withdraw"
            ) {
                openWalletAction(action);
            }

        }
    );

    /* =====================================
       WALLET TABS
    ===================================== */

    depositTab.addEventListener(
        "click",
        function () {
            activateWalletTab("deposit");
        }
    );

    withdrawTab.addEventListener(
        "click",
        function () {
            activateWalletTab("withdraw");
        }
    );

    /* =====================================
       BACK BUTTON
    ===================================== */

    backButton.addEventListener(
        "click",
        returnToDashboard
    );

    /* =====================================
       INITIAL STATE
    ===================================== */

    dashboard.classList.remove(
        "wallet-action-focus"
    );

    activateWalletTab("deposit");

    console.log(
        "NEXUS: Focused Wallet Actions initialized successfully."
    );

})();




/* =========================================
   27. MEMBER DEPOSIT PROCESSING
   SAVINGS + PENSION PAYSTACK TEST
========================================= */

const depositForm = getElement("depositForm");
const depositDestination = getElement("depositDestination");
const depositPaymentDetails = getElement("depositPaymentDetails");
const depositPensionDetails = getElement("depositPensionDetails");
const depositDestinationNotice = getElement("depositDestinationNotice");
const depositSubmitButton = getElement("depositSubmitButton");


/* =========================================
   27A. DESTINATION DISPLAY
========================================= */

function updateDepositDestinationUI() {

    const destination = depositDestination?.value || "";

    if (depositPaymentDetails) {
        depositPaymentDetails.hidden =
            destination !== "savings";
    }

    if (depositPensionDetails) {
        depositPensionDetails.hidden =
            destination !== "pension";
    }

    if (depositDestinationNotice) {

        if (destination === "savings") {

            depositDestinationNotice.textContent =
                "Savings deposits are processed through Paystack.";

        } else if (destination === "pension") {

            if (!memberPensionRequestEnabled) {

                depositDestinationNotice.textContent =
                    "Pension deposits are currently unavailable. Your account must be operational and your classification verified before making a contribution.";

            } else {

                depositDestinationNotice.textContent =
                    "Pension contributions use the Paystack test-payment process. After successful server-side payment verification, the full contribution is credited to your main Pension balance. Each contribution matures after one year.";

            }

        } else {

            depositDestinationNotice.textContent =
                "Select a destination to continue.";

        }
    }

    if (depositSubmitButton) {

        depositSubmitButton.textContent =
            destination === "pension"
                ? "Continue to Pension Payment"
                : destination === "savings"
                    ? "Continue to Deposit"
                    : "Continue";

        depositSubmitButton.disabled =
            destination === "pension" &&
            !memberPensionRequestEnabled;
    }
}


/* DESTINATION CHANGE */

if (depositDestination) {

    depositDestination.addEventListener(
        "change",
        updateDepositDestinationUI
    );

    updateDepositDestinationUI();
}


/* =========================================
   27B. FORM SUBMISSION
   SAVINGS AND PENSION PAYMENT INITIALIZATION
========================================= */

if (depositForm) {

    depositForm.addEventListener(
        "submit",
        async function(event) {

            event.preventDefault();

            const destination =
                depositDestination?.value;

            const amount = Number(
                getElement("depositAmount")?.value
            );

            const submitButton =
                depositSubmitButton ||
                depositForm.querySelector(
                    'button[type="submit"]'
                );


            /* =====================================
               COMMON VALIDATION
            ===================================== */

            if (
                !["savings", "pension"].includes(destination)
            ) {

                showMessage(
                    "Please select a valid deposit destination."
                );

                return;
            }

            if (
                !Number.isFinite(amount) ||
                amount < 1 ||
                amount > 100000
            ) {

                showMessage(
                    "Enter an amount between GHS 1 and GHS 100,000."
                );

                return;
            }


            /* =====================================
               AUTHENTICATION
            ===================================== */

            if (submitButton) {
                submitButton.disabled = true;
            }

            try {

                const {
                    data: authData,
                    error: authError
                } = await nexusSupabase.auth.getUser();

                if (authError) {
                    throw authError;
                }

                if (!authData?.user) {

                    throw new Error(
                        "Your session has expired. Please log in again."
                    );
                }


                /* =====================================
                   PENSION PAYSTACK TEST DEPOSIT
                   SERVER-SIDE VERIFICATION REQUIRED
                ===================================== */

                if (destination === "pension") {

                    if (!memberPensionRequestEnabled) {

                        throw new Error(
                            "Your Pension account is not yet operational or your classification has not been verified."
                        );
                    }

                    const selectedMethod =
                        getElement("pensionDepositMethod")?.value;

                    const phone =
                        getElement("pensionDepositPhone")
                            ?.value.trim();

                    const pensionMethodMap = {

                        mtn_momo: "mtn",

                        telecel_cash: "vod",

                        at_money: "atl"

                    };

                    const method =
                        pensionMethodMap[selectedMethod];


                    if (!method) {

                        throw new Error(
                            "Please select a valid Pension mobile money network."
                        );
                    }

                    if (!/^0\d{9}$/.test(phone)) {

                        throw new Error(
                            "Enter a valid 10-digit Ghana mobile money number."
                        );
                    }

                    if (submitButton) {

                        submitButton.textContent =
                            "Connecting to Paystack...";
                    }


                    const {
                        data,
                        error
                    } = await nexusSupabase.functions.invoke(
                        "nexus-pension-deposit",
                        {
                            body: {
                                amount,
                                method,
                                phone
                            }
                        }
                    );


                    if (error) {

                        throw new Error(
                            error.message ||
                            "Unable to initialize your Pension payment."
                        );
                    }

                    if (
                        !data ||
                        data.success !== true ||
                        !data.authorization_url
                    ) {

                        throw new Error(
                            data?.message ||
                            "Paystack did not return a Pension payment link."
                        );
                    }


                    console.log(
                        "Pension test deposit initialized:",
                        data.reference
                    );


                    /*
                       Do not credit the Pension balance here.

                       The verified Paystack webhook is responsible
                       for posting the contribution to the main
                       Pension account after successful verification.
                    */

                    window.location.assign(
                        data.authorization_url
                    );

                    return;
                }


                /* =====================================
                   SAVINGS DEPOSIT
                   ORIGINAL PAYSTACK PROCESS
                ===================================== */

                const selectedMethod =
                    getElement("depositMethod")?.value;

                const phone =
                    getElement("depositPhone")?.value.trim();

                const methodMap = {

                    mtn_momo: "mtn",

                    telecel_cash: "telecel",

                    at_money: "at"

                };

                const method =
                    methodMap[selectedMethod];


                if (!method) {

                    throw new Error(
                        "Please select a valid Savings deposit method."
                    );
                }

                if (!/^0\d{9}$/.test(phone)) {

                    throw new Error(
                        "Enter a valid 10-digit Ghana mobile money number."
                    );
                }

                if (submitButton) {

                    submitButton.textContent =
                        "Connecting to Paystack...";
                }


                const {
                    data,
                    error
                } = await nexusSupabase.functions.invoke(
                    "nexus-deposit",
                    {
                        body: {
                            amount,
                            method,
                            phone
                        }
                    }
                );


                if (error) {

                    throw new Error(
                        error.message ||
                        "Unable to initialize your Savings deposit."
                    );
                }

                if (
                    !data ||
                    data.success !== true ||
                    !data.authorization_url
                ) {

                    throw new Error(
                        data?.message ||
                        "Paystack did not return a payment link."
                    );
                }


                console.log(
                    "Savings deposit initialized:",
                    data.reference
                );


                window.location.assign(
                    data.authorization_url
                );


            } catch (error) {

                console.error(
                    "Deposit processing error:",
                    error
                );

                showMessage(
                    error.message ||
                    "Unable to complete your deposit. Please try again."
                );

            } finally {

                if (submitButton) {

                    submitButton.disabled = false;

                    updateDepositDestinationUI();
                }
            }

        }
    );
}






/* =========================================
   28. MEMBER WITHDRAWAL REQUEST
========================================= */

const withdrawalForm = getElement("withdrawalForm");

if (withdrawalForm) {

    withdrawalForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const amount = Number(
            getElement("withdrawAmount")?.value
        );

        const method =
            getElement("withdrawMethod")?.value;

        const accountName =
            getElement("withdrawAccountName")?.value.trim();

        const accountNumber =
            getElement("withdrawPhone")?.value.trim();

        const note =
            getElement("withdrawNote")?.value.trim() || null;

        if (!Number.isFinite(amount) || amount <= 0) {

            showMessage(
                "Please enter a valid withdrawal amount."
            );

            return;
        }

        if (!method) {

            showMessage(
                "Please select a withdrawal method."
            );

            return;
        }

        if (!accountName || accountName.length < 2) {

            showMessage(
                "Please enter the recipient's full account name."
            );

            return;
        }

        if (!accountNumber || accountNumber.length < 5) {

            showMessage(
                "Please enter a valid mobile money or bank account number."
            );

            return;
        }

        const paymentDetails =
            "Account Name: " + accountName +
            " | Account Number: " + accountNumber;

        const submitButton = withdrawalForm.querySelector(
            'button[type="submit"]'
        );

        if (submitButton) {

            submitButton.disabled = true;

            submitButton.textContent =
                "Submitting Request...";
        }

        try {

            const {
                data: authData,
                error: authError
            } = await nexusSupabase.auth.getUser();

            if (authError) throw authError;

            if (!authData.user) {

                throw new Error(
                    "Your session has expired. Please log in again."
                );
            }

            const {
                data,
                error
            } = await nexusSupabase.rpc(
                "submit_withdrawal_request",
                {
                    p_amount: amount,
                    p_method: method,
                    p_payment_details: paymentDetails,
                    p_note: note
                }
            );

            if (error) throw error;

            if (!data || data.success !== true) {

                throw new Error(
                    data?.message ||
                    "Your withdrawal request could not be submitted."
                );
            }

            withdrawalForm.reset();

            await loadMemberWallet(authData.user);

            await loadMemberTransactions(authData.user);

            await loadPendingWithdrawals(authData.user);

            await loadNexusNotifications(authData.user);

            showMessage(
                "Withdrawal request submitted successfully!\n\n" +

                "Amount: " + formatMoney(amount) + "\n" +

                "Recipient Name: " + accountName + "\n" +

                "Account Number: " + accountNumber + "\n" +

                "Withdrawal Method: " + method + "\n" +

                "Status: Pending\n" +

                "Request ID: " + data.request_id + "\n\n" +

                "Your money is reserved while the request awaits review. It is not yet paid out."
            );

            console.log(
                "Withdrawal request submitted:",
                data
            );

        } catch (error) {

            console.error(
                "Withdrawal request error:",
                error
            );

            showMessage(
                error.message ||
                "Unable to submit your withdrawal request. Please try again."
            );

        } finally {

            if (submitButton) {

                submitButton.disabled = false;

                submitButton.textContent =
                    "Submit Withdrawal Request";
            }
        }

    });
}


/* =========================================
   28A. MEMBER PENSION WITHDRAWAL REQUEST
   MAIN PENSION ACCOUNT — SIMULATION ONLY
========================================= */

const pensionWithdrawalForm = getElement(
    "pensionWithdrawalForm"
);

if (
    pensionWithdrawalForm &&
    pensionWithdrawalForm.dataset.initialized !== "true"
) {

    pensionWithdrawalForm.dataset.initialized = "true";

    pensionWithdrawalForm.addEventListener(
        "submit",
        async function(event) {

            event.preventDefault();

            const amount = Number(
                getElement("pensionWithdrawalAmount")?.value
            );

            const reason =
                getElement("pensionWithdrawalReason")
                    ?.value.trim() || null;

            const messageElement = getElement(
                "pensionWithdrawalMessage"
            );

            const submitButton = getElement(
                "pensionWithdrawalSubmitButton"
            );

            if (
                !Number.isFinite(amount) ||
                amount <= 0
            ) {

                showMessage(
                    "Please enter a valid Pension withdrawal amount."
                );

                return;
            }

            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Submitting Request...";
            }

            if (messageElement) {
                messageElement.textContent = "";
            }

            try {

                const {
                    data: authData,
                    error: authError
                } = await nexusSupabase.auth.getUser();

                if (authError) throw authError;

                if (!authData.user) {
                    throw new Error(
                        "Your session has expired. Please log in again."
                    );
                }

                /*
                 * The pension withdrawal RPC uses the
                 * main pension account. No subaccount is used.
                 *
                 * The old p_sub_account_id argument remains
                 * for frontend compatibility and must be NULL.
                 */

                const {
                    data,
                    error
                } = await nexusSupabase.rpc(
                    "submit_nexus_pension_test_withdrawal_request",
                    {
                        p_sub_account_id: null,
                        p_requested_amount: amount,
                        p_reason: reason
                    }
                );

                if (error) throw error;

                if (!data || data.success !== true) {
                    throw new Error(
                        data?.message ||
                        "Your Pension withdrawal request could not be submitted."
                    );
                }

                pensionWithdrawalForm.reset();

                /*
                 * Refresh the member's Pension information.
                 */

                await loadMemberPension(authData.user);

                if (messageElement) {
                    messageElement.textContent =
                        data.message ||
                        "Your Pension withdrawal request was submitted successfully.";
                }

                showMessage(
                    "Pension withdrawal request submitted successfully!\n\n" +
                    "Amount: " + formatMoney(amount) + "\n" +
                    "Status: Submitted for administrator review\n\n" +
                    "This is a simulation-only request. " +
                    "No money has been transferred or deducted."
                );

                console.log(
                    "Pension withdrawal request submitted:",
                    data
                );

            } catch (error) {

                console.error(
                    "PENSION WITHDRAWAL REQUEST ERROR:",
                    error
                );

                if (messageElement) {
                    messageElement.textContent =
                        error.message ||
                        "Unable to submit your Pension withdrawal request.";
                }

                showMessage(
                    error.message ||
                    "Unable to submit your Pension withdrawal request. Please try again."
                );

            } finally {

                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent =
                        "Submit Pension Withdrawal Request";
                }

            }

        }
    );

}


/* =========================================
   29. MEMBER TRANSACTION FILTERS
========================================= */

function initializeTransactionFilters() {

    const filterContainer =
        getElement("transactionFilters");

    const transactionList =
        getElement("transactionList");

    if (!filterContainer || !transactionList) {
        return;
    }

    /*
     * Prevent duplicate event listeners if this function
     * is called more than once.
     */

    if (filterContainer.dataset.initialized === "true") {
        return;
    }

    filterContainer.dataset.initialized = "true";


    /* Transaction type buttons */

    filterContainer.addEventListener("click", function(event) {

        const button = event.target.closest(
            "button[data-filter]"
        );

        if (!button) return;

        filterContainer.querySelectorAll(
            "button[data-filter]"
        ).forEach(item => {

            item.classList.remove("active");

        });

        button.classList.add("active");

        renderMemberTransactions();
    });


    /* Date preset */

    const datePreset =
        getElement("statementDatePreset");

    const customDates =
        getElement("customStatementDates");

    if (datePreset) {

        datePreset.addEventListener("change", function() {

            if (customDates) {

                customDates.hidden =
                    datePreset.value !== "custom";
            }

        });
    }


    /* Apply filters */

    const applyButton =
        getElement("applyStatementFilters");

    if (applyButton) {

        applyButton.addEventListener("click", function() {

            renderMemberTransactions();

        });
    }


    /* Reset filters */

    const resetButton =
        getElement("resetStatementFilters");

    if (resetButton) {

        resetButton.addEventListener("click", function() {

            if (datePreset) {
                datePreset.value = "all";
            }

            if (customDates) {
                customDates.hidden = true;
            }

            const startDate =
                getElement("statementStartDate");

            const endDate =
                getElement("statementEndDate");

            const status =
                getElement("statementStatus");

            const reference =
                getElement("statementReferenceSearch");

            if (startDate) startDate.value = "";
            if (endDate) endDate.value = "";

            if (status) status.value = "all";

            if (reference) reference.value = "";

            filterContainer.querySelectorAll(
                "button[data-filter]"
            ).forEach(item => {

                item.classList.toggle(
                    "active",
                    item.dataset.filter === "all"
                );

            });

            renderMemberTransactions();

        });
    }


    /* Search when Enter is pressed */

    const referenceSearch =
        getElement("statementReferenceSearch");

    if (referenceSearch) {

        referenceSearch.addEventListener("keydown", function(event) {

            if (event.key === "Enter") {

                event.preventDefault();

                renderMemberTransactions();
            }
        });
    }


    /* Export buttons */

    const pdfButton =
        getElement("downloadStatementPDF");

    if (pdfButton) {

        pdfButton.addEventListener("click", function() {

            downloadMemberStatementPDF();

        });
    }

    const excelButton =
        getElement("downloadStatementExcel");

    if (excelButton) {

        excelButton.addEventListener("click", function() {

            downloadMemberStatementExcel();

        });
    }
}


/* =========================================
   30. MEMBER STATEMENT EXPORT DATA
========================================= */

function getMemberStatementExportData() {

    const result = getFilteredMemberTransactions();

    if (!result.valid) {

        alert(result.message);

        return null;
    }

    if (result.transactions.length === 0) {

        alert("There are no matching transactions to export.");

        return null;
    }

    return {
        transactions: result.transactions,
        totals: calculateMemberStatementTotals(
            result.transactions
        )
    };
}


function getMemberStatementPeriodLabel() {

    const preset =
        getElement("statementDatePreset")?.value || "all";

    if (preset === "today") return "Today";

    if (preset === "yesterday") return "Yesterday";

    if (preset === "last7") return "Last 7 Days";

    if (preset === "last30") return "Last 30 Days";

    if (preset === "custom") {

        return (
            (getElement("statementStartDate")?.value || "") +
            " to " +
            (getElement("statementEndDate")?.value || "")
        );
    }

    return "All Dates";
}




/* =========================================
   31. MEMBER STATEMENT PDF EXPORT
========================================= */

function downloadMemberStatementPDF() {

    // HTML escaping is local to this function.
    // This prevents ReferenceError issues caused by scope.
    const escapeStatementHTML = (value) => {

        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");

    };

    try {

        /* =========================================
           1. LOAD STATEMENT DATA
        ========================================= */

        const exportData = getMemberStatementExportData();

        if (!exportData) {

            alert(
                "Unable to prepare your account statement. Please try again."
            );

            return;

        }

        if (!memberStatementAccount) {

            alert(
                "Member account details are not available. " +
                "Please refresh your dashboard and try again."
            );

            return;

        }

        const transactions = Array.isArray(exportData.transactions)
            ? exportData.transactions
            : [];

        const totals = exportData.totals;

        if (!totals) {

            alert(
                "Statement totals could not be loaded. Please try again."
            );

            return;

        }

        const account = memberStatementAccount;


        /* =========================================
           2. OPEN PRINT WINDOW
        ========================================= */

        const printWindow = window.open(
            "",
            "_blank",
            "width=1100,height=850"
        );

        if (!printWindow) {

            alert(
                "Your browser blocked the statement window. " +
                "Please allow pop-ups for this website and try again."
            );

            return;

        }


        /* =========================================
           3. STATEMENT INFORMATION
        ========================================= */

        const generatedDate = new Date();

        const generatedAt =
            generatedDate.toLocaleString("en-GH");

        const statementReference =
            "NWP-STMT-" +
            generatedDate.toISOString()
                .replace(/[-:TZ.]/g, "")
                .slice(0, 14);


        /* =========================================
           4. SAFE CURRENCY FORMAT
        ========================================= */

        const safeMoney = (value) => {

            const amount = Number(value);

            return Number.isFinite(amount)
                ? amount.toFixed(2)
                : "0.00";

        };


        /* =========================================
           5. BUILD TRANSACTION ROWS
        ========================================= */

        const rows = transactions.map(transaction => {

            const reference =
                getMemberTransactionReference(transaction);

            const amount =
                Number(transaction.amount) || 0;

            const transactionDate = transaction.created_at
                ? new Date(transaction.created_at)
                : null;

            const validDate =
                transactionDate &&
                !Number.isNaN(transactionDate.getTime());

            const transactionLabel =
                getMemberTransactionLabel(transaction);

            const statusLabel =
                getMemberTransactionStatusLabel(
                    transaction.status
                );

            return `
                <tr>

                    <td>
                        ${escapeStatementHTML(transactionLabel)}
                    </td>

                    <td>
                        ${escapeStatementHTML(reference || "—")}
                    </td>

                    <td>
                        ${escapeStatementHTML(
                            validDate
                                ? transactionDate.toLocaleString("en-GH", {
                                    dateStyle: "medium",
                                    timeStyle: "short"
                                })
                                : "—"
                        )}
                    </td>

                    <td class="amount">
                        ${transaction.type === "deposit" ? "+" : "-"}
                        GH₵${safeMoney(amount)}
                    </td>

                    <td>
                        ${escapeStatementHTML(statusLabel)}
                    </td>

                </tr>
            `;

        }).join("");


        /* =========================================
           6. BUILD STATEMENT HTML
        ========================================= */

        const html = `

            <!DOCTYPE html>

            <html lang="en">

            <head>

                <meta charset="UTF-8">

                <meta name="viewport"
                    content="width=device-width, initial-scale=1.0">

                <title>
                    NEXUS WEALTH PARTNERS - Account Statement
                </title>

                <style>

                    * {
                        box-sizing: border-box;
                    }

                    body {
                        font-family: Arial, sans-serif;
                        color: #263747;
                        margin: 0;
                        padding: 35px;
                        background: #ffffff;
                    }

                    .statement {
                        max-width: 1050px;
                        margin: auto;
                    }

                    .header {
                        border-bottom: 4px solid #087443;
                        padding-bottom: 18px;
                        margin-bottom: 25px;
                    }

                    .brand {
                        color: #102b46;
                        font-size: 25px;
                        font-weight: 800;
                        letter-spacing: 1px;
                        margin: 0;
                    }

                    .brand-subtitle {
                        color: #64748b;
                        font-size: 12px;
                        margin-top: 6px;
                        letter-spacing: 2px;
                    }

                    .document-title {
                        text-align: right;
                        margin-top: 22px;
                    }

                    .document-title h2 {
                        color: #102b46;
                        margin: 0 0 5px;
                        font-size: 21px;
                    }

                    .document-title p {
                        margin: 0;
                        color: #64748b;
                        font-size: 12px;
                    }

                    .account-section {
                        border: 1px solid #dce4eb;
                        border-radius: 7px;
                        padding: 18px;
                        margin-bottom: 22px;
                    }

                    .section-title {
                        color: #102b46;
                        font-size: 14px;
                        font-weight: 700;
                        border-bottom: 1px solid #e2e8f0;
                        padding-bottom: 10px;
                        margin: 0 0 14px;
                    }

                    .account-grid {
                        display: grid;
                        grid-template-columns: repeat(2, 1fr);
                        gap: 15px 30px;
                    }

                    .detail-label {
                        color: #64748b;
                        font-size: 10px;
                        text-transform: uppercase;
                        letter-spacing: .5px;
                        margin-bottom: 5px;
                    }

                    .detail-value {
                        color: #102b46;
                        font-size: 13px;
                        font-weight: 700;
                        overflow-wrap: anywhere;
                    }

                    .statement-meta {
                        background: #f8fafc;
                        padding: 14px 18px;
                        border-radius: 6px;
                        margin-bottom: 22px;
                        display: grid;
                        grid-template-columns: repeat(2, 1fr);
                        gap: 12px;
                    }

                    .summary {
                        display: grid;
                        grid-template-columns: repeat(3, 1fr);
                        gap: 12px;
                        margin: 20px 0;
                    }

                    .summary-card {
                        border: 1px solid #dce4eb;
                        border-radius: 6px;
                        padding: 14px;
                    }

                    .summary-card span {
                        display: block;
                        color: #64748b;
                        font-size: 11px;
                    }

                    .summary-card strong {
                        display: block;
                        color: #102b46;
                        font-size: 17px;
                        margin-top: 8px;
                    }

                    table {
                        width: 100%;
                        border-collapse: collapse;
                        margin-top: 18px;
                        font-size: 11px;
                    }

                    th, td {
                        border: 1px solid #dce4eb;
                        padding: 10px 8px;
                        text-align: left;
                    }

                    th {
                        background: #102b46;
                        color: white;
                        font-size: 10px;
                        text-transform: uppercase;
                        -webkit-print-color-adjust: exact;
                        print-color-adjust: exact;
                    }

                    tbody tr:nth-child(even) {
                        background: #f8fafc;
                    }

                    .amount {
                        white-space: nowrap;
                        font-weight: 700;
                    }

                    .empty-row {
                        text-align: center;
                        padding: 25px;
                        color: #64748b;
                    }

                    .footer {
                        border-top: 1px solid #dce4eb;
                        margin-top: 35px;
                        padding-top: 15px;
                        color: #64748b;
                        font-size: 10px;
                        line-height: 1.7;
                        text-align: center;
                    }

                    @media print {

                        body {
                            padding: 10px;
                        }

                        .statement {
                            max-width: none;
                        }

                        thead {
                            display: table-header-group;
                        }

                        tr {
                            page-break-inside: avoid;
                        }

                    }

                    @media (max-width: 600px) {

                        body {
                            padding: 15px;
                        }

                        .account-grid,
                        .statement-meta {
                            grid-template-columns: 1fr;
                        }

                        .summary {
                            grid-template-columns: 1fr;
                        }

                        table {
                            font-size: 9px;
                        }

                        th, td {
                            padding: 6px 4px;
                        }

                    }

                </style>

            </head>

            <body>

                <div class="statement">

                    <div class="header">

                        <h1 class="brand">
                            NEXUS WEALTH PARTNERS
                        </h1>

                        <div class="brand-subtitle">
                            FINANCIAL SERVICES
                        </div>

                        <div class="document-title">

                            <h2>ACCOUNT STATEMENT</h2>

                            <p>
                                Official Member Transaction Record
                            </p>

                        </div>

                    </div>


                    <div class="account-section">

                        <h3 class="section-title">
                            ACCOUNT HOLDER INFORMATION
                        </h3>

                        <div class="account-grid">

                            <div>

                                <div class="detail-label">
                                    Account Holder
                                </div>

                                <div class="detail-value">
                                    ${escapeStatementHTML(account.full_name)}
                                </div>

                            </div>

                            <div>

                                <div class="detail-label">
                                    Member ID
                                </div>

                                <div class="detail-value">
                                    ${escapeStatementHTML(account.member_id)}
                                </div>

                            </div>

                            <div>

                                <div class="detail-label">
                                    Registered Phone Number
                                </div>

                                <div class="detail-value">
                                    ${escapeStatementHTML(account.phone)}
                                </div>

                            </div>

                            <div>

                                <div class="detail-label">
                                    Registered Email Address
                                </div>

                                <div class="detail-value">
                                    ${escapeStatementHTML(account.email)}
                                </div>

                            </div>

                            <div>

                                <div class="detail-label">
                                    Account Status
                                </div>

                                <div class="detail-value">
                                    ${escapeStatementHTML(account.account_status)}
                                </div>

                            </div>

                        </div>

                    </div>


                    <div class="statement-meta">

                        <div>

                            <div class="detail-label">
                                Statement Period
                            </div>

                            <div class="detail-value">
                                ${escapeStatementHTML(
                                    getMemberStatementPeriodLabel()
                                )}
                            </div>

                        </div>

                        <div>

                            <div class="detail-label">
                                Statement Reference
                            </div>

                            <div class="detail-value">
                                ${escapeStatementHTML(statementReference)}
                            </div>

                        </div>

                        <div>

                            <div class="detail-label">
                                Date Generated
                            </div>

                            <div class="detail-value">
                                ${escapeStatementHTML(generatedAt)}
                            </div>

                        </div>

                    </div>


                    <h3 class="section-title">
                        TRANSACTION SUMMARY
                    </h3>

                    <div class="summary">

                        <div class="summary-card">

                            <span>
                                Total Successful Deposits
                            </span>

                            <strong>
                                GH₵${safeMoney(totals.totalDeposits)}
                            </strong>

                        </div>

                        <div class="summary-card">

                            <span>
                                Total Wallet Debits
                            </span>

                            <strong>
                                GH₵${safeMoney(totals.totalWithdrawals)}
                            </strong>

                        </div>

                        <div class="summary-card">

                            <span>
                                Matching Transactions
                            </span>

                            <strong>
                                ${Number(totals.transactionCount) || 0}
                            </strong>

                        </div>

                    </div>


                    <h3 class="section-title">
                        TRANSACTION DETAILS
                    </h3>

                    <table>

                        <thead>

                            <tr>
                                <th>Transaction</th>
                                <th>Reference</th>
                                <th>Date</th>
                                <th>Amount</th>
                                <th>Status</th>
                            </tr>

                        </thead>

                        <tbody>

                            ${rows || `
                                <tr>
                                    <td colspan="5" class="empty-row">
                                        No matching transactions found.
                                    </td>
                                </tr>
                            `}

                        </tbody>

                    </table>


                    <div class="footer">

                        <strong>
                            NEXUS WEALTH PARTNERS
                        </strong>

                        <p>
                            This statement is generated from the
                            transaction records available in your
                            NEXUS member account.
                        </p>

                        <p>
                            This document is intended for account
                            information and record-keeping purposes.
                        </p>

                        <p>
                            Statement Reference:
                            ${escapeStatementHTML(statementReference)}
                        </p>

                    </div>

                </div>

            </body>

            </html>

        `;


        /* =========================================
           7. WRITE STATEMENT INTO PRINT WINDOW
        ========================================= */

        printWindow.document.open();

        printWindow.document.write(html);

        printWindow.document.close();


        /* =========================================
           8. VERIFY STATEMENT DOCUMENT
        ========================================= */

        if (
            !printWindow.document.body ||
            !printWindow.document.body.innerHTML.trim()
        ) {

            printWindow.close();

            throw new Error(
                "The statement document could not be rendered."
            );

        }


        /* =========================================
           9. START PRINTING AFTER RENDERING
        ========================================= */

        let printStarted = false;

        const startPrinting = () => {

            if (printStarted || printWindow.closed) {
                return;
            }

            printStarted = true;

            printWindow.focus();

            setTimeout(() => {

                if (printWindow.closed) {
                    return;
                }

                printWindow.print();

            }, 800);

        };


        if (
            printWindow.document.readyState === "complete"
        ) {

            startPrinting();

        } else {

            printWindow.addEventListener(
                "load",
                startPrinting,
                { once: true }
            );

            // Fallback in case the load event has already passed.
            setTimeout(() => {

                if (!printStarted && !printWindow.closed) {
                    startPrinting();
                }

            }, 1000);

        }

    } catch (error) {

        console.error(
            "Member statement PDF export error:",
            error
        );

        alert(
            "Unable to generate your account statement. " +
            "Please refresh the dashboard and try again."
        );

    }

}








/* =========================================================
   32. PROFESSIONAL MEMBER STATEMENT EXCEL EXPORT
   NEXUS WEALTH PARTNERS

   Professional branded Excel statement.
   No transaction summary.
   Read-only export.
   Does not modify wallet balances or transactions.
========================================================= */

function downloadMemberStatementExcel() {

    const exportData = getMemberStatementExportData();

    if (!exportData) return;

    if (
        typeof XLSX === "undefined" ||
        !XLSX.utils ||
        !XLSX.writeFile
    ) {

        alert(
            "The professional Excel library could not be loaded. " +
            "Please refresh the page and try again."
        );

        return;
    }


    const transactions = exportData.transactions || [];

    const generatedDate = new Date();

    const statementReference =
        "NWP-STMT-" + generatedDate.getTime();


    /* =====================================================
       1. ACCOUNT HOLDER INFORMATION
    ===================================================== */

    function getProfileText(elementId, fallback) {

        const element =
            document.getElementById(elementId);

        const value =
            element?.textContent?.trim();

        return value || fallback;

    }


    const accountName =
        getProfileText("profileName", "Not available");

    const accountEmail =
        getProfileText("profileEmail", "Not available");

    const accountPhone =
        getProfileText("profilePhone", "Not available");

    const memberId =
        getProfileText("profileMemberId", "Not available");

    const accountStatus =
        getProfileText("accountStatus", "Not available");


    /* =====================================================
       2. WORKSHEET STRUCTURE
       TRANSACTION SUMMARY REMOVED
    ===================================================== */

    const worksheetData = [

        ["NEXUS WEALTH PARTNERS"],

        ["OFFICIAL MEMBER TRANSACTION STATEMENT"],

        [],

        ["ACCOUNT HOLDER INFORMATION"],

        [
            "Full Name",
            accountName,
            "",
            "",
            "Member ID",
            memberId
        ],

        [
            "Phone Number",
            accountPhone,
            "",
            "",
            "Email Address",
            accountEmail
        ],

        [
            "Account Status",
            accountStatus,
            "",
            "",
            "Statement Reference",
            statementReference
        ],

        [],

        ["STATEMENT DETAILS"],

        [
            "Statement Period",
            getMemberStatementPeriodLabel(),
            "",
            "",
            "Generated On",
            generatedDate
        ],

        [],

        ["TRANSACTION DETAILS"],

        [
            "No.",
            "Transaction",
            "Reference",
            "Date",
            "Type",
            "Amount (GHS)",
            "Status",
            "Wallet Debited / Restored"
        ]

    ];


    /* =====================================================
       3. TRANSACTION RECORDS
    ===================================================== */

    transactions.forEach((transaction, index) => {

        const amount =
            Number(transaction.amount) || 0;

        const transactionDate =
            transaction.created_at
                ? new Date(transaction.created_at)
                : null;

        const validDate =
            transactionDate &&
            !Number.isNaN(transactionDate.getTime());


        
let walletAction = "—";

if (
    transaction.type === "withdrawal" &&
    !transaction.is_pension_transaction
) {

    const debited =
        transaction.wallet_debited === true;

    const restored =
        transaction.wallet_restored === true;

    walletAction =
        "Debited: " +
        (debited ? "Yes" : "No") +
        " | Restored: " +
        (restored ? "Yes" : "No");
}



        worksheetData.push([

            index + 1,

            getMemberTransactionLabel(transaction),

            getMemberTransactionReference(transaction) || "—",

            validDate ? transactionDate : "—",

            transaction.is_pension_transaction
    ? (
        transaction.type === "deposit"
            ? "Pension Credit"
            : "Pension Debit"
    )
    : (
        transaction.type === "deposit"
            ? "Savings Deposit"
            : "Savings Withdrawal"
    ),

            amount,

            getMemberTransactionStatusLabel(
                transaction.status
            ),

            walletAction

        ]);

    });


    /* =====================================================
       4. CREATE WORKSHEET
    ===================================================== */

    const worksheet =
        XLSX.utils.aoa_to_sheet(worksheetData);


    /* =====================================================
       5. CORRECT ROW POSITIONS
       SUMMARY ROWS REMOVED
    ===================================================== */

    const titleRow = 0;

    const subtitleRow = 1;

    const accountHeadingRow = 3;

    const accountFirstRow = 4;

    const statementHeadingRow = 8;

    const statementDetailsRow = 9;

    const transactionHeadingRow = 11;

    const transactionHeaderRow = 12;

    const firstTransactionRow = 13;

    const lastTransactionRow =
        firstTransactionRow + transactions.length - 1;


    /* =====================================================
       6. MERGED CELLS
    ===================================================== */

    worksheet["!merges"] = [

        // Main company heading
        {
            s: { r: titleRow, c: 0 },
            e: { r: titleRow, c: 7 }
        },

        // Subtitle
        {
            s: { r: subtitleRow, c: 0 },
            e: { r: subtitleRow, c: 7 }
        },

        // Account information heading
        {
            s: { r: accountHeadingRow, c: 0 },
            e: { r: accountHeadingRow, c: 7 }
        },

        // Statement details heading
        {
            s: { r: statementHeadingRow, c: 0 },
            e: { r: statementHeadingRow, c: 7 }
        },

        // Transaction details heading
        {
            s: { r: transactionHeadingRow, c: 0 },
            e: { r: transactionHeadingRow, c: 7 }
        },


        // Account information
        {
            s: { r: 4, c: 1 },
            e: { r: 4, c: 3 }
        },

        {
            s: { r: 4, c: 5 },
            e: { r: 4, c: 7 }
        },

        {
            s: { r: 5, c: 1 },
            e: { r: 5, c: 3 }
        },

        {
            s: { r: 5, c: 5 },
            e: { r: 5, c: 7 }
        },

        {
            s: { r: 6, c: 1 },
            e: { r: 6, c: 3 }
        },

        {
            s: { r: 6, c: 5 },
            e: { r: 6, c: 7 }
        },


        // Statement details
        {
            s: { r: 9, c: 1 },
            e: { r: 9, c: 3 }
        },

        {
            s: { r: 9, c: 5 },
            e: { r: 9, c: 7 }
        }

    ];


    /* =====================================================
       7. PROFESSIONAL COLOUR PALETTE
    ===================================================== */

    const navy = "102B46";

    const blue = "1D4E75";

    const lightBlue = "EAF1F7";

    const lighterBlue = "F5F8FC";

    const borderColour = "D6E0EA";

    const darkText = "263747";

    const white = "FFFFFF";


    /* =====================================================
       8. STYLE HELPERS
    ===================================================== */

    function applyCellStyle(cellAddress, style) {

        if (!worksheet[cellAddress]) return;

        worksheet[cellAddress].s = style;

    }


    function applyRowStyle(rowNumber, columnCount, style) {

        for (
            let column = 0;
            column < columnCount;
            column++
        ) {

            const address = XLSX.utils.encode_cell({

                r: rowNumber,

                c: column

            });

            applyCellStyle(address, style);

        }

    }


    const thinBorder = {

        top: {
            style: "thin",
            color: borderColour
        },

        bottom: {
            style: "thin",
            color: borderColour
        },

        left: {
            style: "thin",
            color: borderColour
        },

        right: {
            style: "thin",
            color: borderColour
        }

    };


    /* =====================================================
       9. MAIN COMPANY HEADING
    ===================================================== */

    applyCellStyle("A1", {

        font: {

            name: "Arial",

            sz: 22,

            bold: true,

            color: {
                rgb: white
            }

        },

        fill: {

            patternType: "solid",

            fgColor: {
                rgb: navy
            }

        },

        alignment: {

            horizontal: "center",

            vertical: "center"

        }

    });


    applyCellStyle("A2", {

        font: {

            name: "Arial",

            sz: 11,

            bold: true,

            color: {
                rgb: white
            }

        },

        fill: {

            patternType: "solid",

            fgColor: {
                rgb: blue
            }

        },

        alignment: {

            horizontal: "center",

            vertical: "center"

        }

    });


    /* =====================================================
       10. SECTION HEADINGS
    ===================================================== */

    [

        accountHeadingRow,

        statementHeadingRow,

        transactionHeadingRow

    ].forEach(rowNumber => {

        applyRowStyle(rowNumber, 8, {

            font: {

                name: "Arial",

                sz: 11,

                bold: true,

                color: {
                    rgb: white
                }

            },

            fill: {

                patternType: "solid",

                fgColor: {
                    rgb: navy
                }

            },

            alignment: {

                vertical: "center",

                indent: 1

            }

        });

    });


    /* =====================================================
       11. ACCOUNT HOLDER INFORMATION
    ===================================================== */

    [4, 5, 6].forEach(rowNumber => {

        for (
            let column = 0;
            column < 8;
            column++
        ) {

            const address = XLSX.utils.encode_cell({

                r: rowNumber,

                c: column

            });


            const isLabel =
                column === 0 || column === 4;


            applyCellStyle(address, {

                font: {

                    name: "Arial",

                    sz: 10,

                    color: {
                        rgb: darkText
                    },

                    bold: isLabel

                },

                fill: {

                    patternType: "solid",

                    fgColor: {

                        rgb: isLabel
                            ? lightBlue
                            : white

                    }

                },

                alignment: {

                    vertical: "center",

                    wrapText: true

                },

                border: thinBorder

            });

        }

    });


    /* =====================================================
       12. STATEMENT DETAILS
    ===================================================== */

    for (
        let column = 0;
        column < 8;
        column++
    ) {

        const address = XLSX.utils.encode_cell({

            r: statementDetailsRow,

            c: column

        });


        const isLabel =
            column === 0 || column === 4;


        applyCellStyle(address, {

            font: {

                name: "Arial",

                sz: 10,

                color: {
                    rgb: darkText
                },

                bold: isLabel

            },

            fill: {

                patternType: "solid",

                fgColor: {

                    rgb: isLabel
                        ? lightBlue
                        : white

                }

            },

            alignment: {

                vertical: "center",

                wrapText: true

            },

            border: thinBorder

        });

    }


    applyCellStyle("F10", {

        font: {

            name: "Arial",

            sz: 10,

            color: {
                rgb: darkText
            }

        },

        alignment: {

            vertical: "center",

            wrapText: true

        },

        numFmt: "dd mmm yyyy hh:mm",

        border: thinBorder

    });


    /* =====================================================
       13. TRANSACTION TABLE HEADER
    ===================================================== */

    applyRowStyle(transactionHeaderRow, 8, {

        font: {

            name: "Arial",

            sz: 10,

            bold: true,

            color: {
                rgb: white
            }

        },

        fill: {

            patternType: "solid",

            fgColor: {
                rgb: blue
            }

        },

        alignment: {

            horizontal: "center",

            vertical: "center",

            wrapText: true

        },

        border: thinBorder

    });


    /* =====================================================
       14. TRANSACTION TABLE BODY
    ===================================================== */

    for (
        let row = firstTransactionRow;
        row <= lastTransactionRow;
        row++
    ) {

        const worksheetRow = row + 1;

        const alternate =
            (row - firstTransactionRow) % 2 === 1;


        for (
            let column = 0;
            column < 8;
            column++
        ) {

            const address = XLSX.utils.encode_cell({

                r: row,

                c: column

            });


            applyCellStyle(address, {

                font: {

                    name: "Arial",

                    sz: 9,

                    color: {
                        rgb: darkText
                    },

                    bold: column === 5

                },

                fill: {

                    patternType: "solid",

                    fgColor: {

                        rgb: alternate
                            ? lighterBlue
                            : white

                    }

                },

                alignment: {

                    vertical: "center",

                    wrapText: true,

                    horizontal:
                        column === 0
                            ? "center"
                            : column === 5
                                ? "right"
                                : "left"

                },

                border: thinBorder

            });

        }


        /* Ghana cedi amount formatting */

        const amountAddress = "F" + worksheetRow;

        applyCellStyle(amountAddress, {

            font: {

                name: "Arial",

                sz: 9,

                bold: true,

                color: {
                    rgb: navy
                }

            },

            fill: {

                patternType: "solid",

                fgColor: {

                    rgb: alternate
                        ? lighterBlue
                        : white

                }

            },

            alignment: {

                horizontal: "right",

                vertical: "center"

            },

            numFmt: '"GH₵" #,##0.00;[Red]-"GH₵" #,##0.00',

            border: thinBorder

        });


        /* Transaction date formatting */

        const dateAddress = "D" + worksheetRow;

        applyCellStyle(dateAddress, {

            font: {

                name: "Arial",

                sz: 9,

                color: {
                    rgb: darkText
                }

            },

            fill: {

                patternType: "solid",

                fgColor: {

                    rgb: alternate
                        ? lighterBlue
                        : white

                }

            },

            alignment: {

                vertical: "center"

            },

            numFmt: "dd mmm yyyy hh:mm",

            border: thinBorder

        });

    }


    /* =====================================================
       15. COLUMN WIDTHS
    ===================================================== */

    worksheet["!cols"] = [

        { wch: 7 },

        { wch: 27 },

        { wch: 30 },

        { wch: 23 },

        { wch: 15 },

        { wch: 20 },

        { wch: 20 },

        { wch: 32 }

    ];


    /* =====================================================
       16. ROW HEIGHTS
    ===================================================== */

    worksheet["!rows"] = [

        { hpt: 38 },

        { hpt: 25 },

        { hpt: 10 },

        { hpt: 24 },

        { hpt: 28 },

        { hpt: 28 },

        { hpt: 28 },

        { hpt: 10 },

        { hpt: 24 },

        { hpt: 30 },

        { hpt: 10 },

        { hpt: 24 },

        { hpt: 34 }

    ];


    for (
        let row = firstTransactionRow;
        row <= lastTransactionRow;
        row++
    ) {

        worksheet["!rows"][row] = {

            hpt: 30

        };

    }


    /* =====================================================
       17. TRANSACTION TABLE FILTER
    ===================================================== */

    if (transactions.length > 0) {

        worksheet["!autofilter"] = {

            ref:
                "A13:H" + (lastTransactionRow + 1)

        };

    }


    /* =====================================================
       18. PRINT SETTINGS
    ===================================================== */

    worksheet["!margins"] = {

        left: 0.35,

        right: 0.35,

        top: 0.55,

        bottom: 0.55,

        header: 0.2,

        footer: 0.2

    };


    worksheet["!pageSetup"] = {

        paperSize: 9,

        orientation: "landscape",

        fitToWidth: 1,

        fitToHeight: 0

    };


    /* =====================================================
       19. WORKBOOK PROPERTIES
    ===================================================== */

    const workbook = XLSX.utils.book_new();

    workbook.Props = {

        Title:
            "NEXUS WEALTH PARTNERS Member Statement",

        Subject:
            "Official Member Transaction Statement",

        Author:
            "NEXUS WEALTH PARTNERS",

        Company:
            "NEXUS WEALTH PARTNERS",

        Category:
            "Financial Statement"

    };


    /* =====================================================
       20. ADD WORKSHEET
    ===================================================== */

    XLSX.utils.book_append_sheet(

        workbook,

        worksheet,

        "Member Statement"

    );


    /* =====================================================
       21. DOWNLOAD EXCEL FILE
    ===================================================== */

    const fileDate =
        generatedDate.toISOString().slice(0, 10);


    XLSX.writeFile(

        workbook,

        "NEXUS_Member_Statement_" + fileDate + ".xlsx",

        {

            bookType: "xlsx",

            cellStyles: true

        }

    );

}





/* =========================================
   30. PROFESSIONAL TRANSACTION RECEIPT
========================================= */

function generateTransactionReceipt(transaction) {

    if (!transaction) return;

    const isDeposit = transaction.type === "deposit";

    const successful = isDeposit
        ? transaction.status === "successful"
        : transaction.status === "completed";

    if (!successful) {
        showMessage(
            "A receipt is only available for a completed transaction."
        );
        return;
    }

    const amount = Number(transaction.amount);

    const reference =
        transaction.reference || transaction.id;

    const date = new Date(
        transaction.created_at
    ).toLocaleString("en-GH", {
        dateStyle: "long",
        timeStyle: "short"
    });

    const method = isDeposit
        ? ({
            mtn: "MTN Mobile Money",
            telecel: "Telecel Cash",
            at: "AT Money",
            mtn_momo: "MTN Mobile Money",
            telecel_cash: "Telecel Cash",
            at_money: "AT Money"
        }[transaction.payment_method] || transaction.payment_method)
        : ({
            mtn_momo: "MTN Mobile Money",
            telecel_cash: "Telecel Cash",
            at_money: "AT Money",
            bank: "Bank Account"
        }[transaction.withdrawal_method] || transaction.withdrawal_method);

    const memberName =
        getElement("profileName")?.textContent || "Nexus Member";

    const memberId =
        getElement("memberId")?.textContent || "Member";

    const memberEmail =
        getElement("profileEmail")?.textContent || "";

    const receiptWindow = window.open(
        "",
        "_blank",
        "width=750,height=850"
    );

    if (!receiptWindow) {
        showMessage(
            "Please allow pop-ups in your browser to view your receipt."
        );
        return;
    }

    const receiptHTML = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Nexus Transaction Receipt</title>

            <style>
                * {
                    box-sizing: border-box;
                }

                body {
                    font-family: Arial, sans-serif;
                    background: #f1f5f9;
                    padding: 25px;
                    color: #1e293b;
                }

                .receipt {
                    max-width: 650px;
                    margin: 20px auto;
                    background: white;
                    padding: 40px;
                    border-radius: 14px;
                    box-shadow: 0 5px 25px rgba(0,0,0,0.08);
                }

                .header {
                    text-align: center;
                    border-bottom: 2px solid #16a34a;
                    padding-bottom: 25px;
                }

                .brand {
                    font-size: 28px;
                    font-weight: bold;
                    color: #123b2a;
                }

                .subtitle {
                    color: #64748b;
                    margin-top: 8px;
                }

                .success {
                    display: inline-block;
                    background: #dcfce7;
                    color: #15803d;
                    padding: 8px 18px;
                    border-radius: 30px;
                    margin-top: 20px;
                    font-weight: bold;
                }

                .amount {
                    text-align: center;
                    margin: 30px 0;
                }

                .amount h1 {
                    font-size: 34px;
                    color: #123b2a;
                    margin: 10px 0;
                }

                .details {
                    margin-top: 25px;
                }

                .detail {
                    display: flex;
                    justify-content: space-between;
                    gap: 15px;
                    padding: 13px 0;
                    border-bottom: 1px solid #e2e8f0;
                }

                .detail span:first-child {
                    color: #64748b;
                }

                .detail strong {
                    text-align: right;
                    overflow-wrap: anywhere;
                }

                .footer {
                    text-align: center;
                    margin-top: 35px;
                    padding-top: 20px;
                    border-top: 1px solid #e2e8f0;
                    color: #64748b;
                    line-height: 1.7;
                }

                .print-button {
                    display: block;
                    margin: 25px auto 0;
                    padding: 14px 28px;
                    background: #123b2a;
                    color: white;
                    border: none;
                    border-radius: 8px;
                    cursor: pointer;
                    font-size: 15px;
                }

                @media print {
                    body {
                        background: white;
                        padding: 0;
                    }

                    .receipt {
                        box-shadow: none;
                        margin: 0 auto;
                    }

                    .print-button {
                        display: none;
                    }
                }
            </style>
        </head>

        <body>
            <div class="receipt">

                <div class="header">
                    <div class="brand">
                        NEXUS WEALTH PARTNERS
                    </div>

                    <div class="subtitle">
                        Official Transaction Receipt
                    </div>

                    <div class="success">
                        ${isDeposit ? "DEPOSIT SUCCESSFUL" : "WITHDRAWAL COMPLETED"}
                    </div>
                </div>

                <div class="amount">
                    <p>
                        ${isDeposit ? "Amount Deposited" : "Amount Withdrawn"}
                    </p>

                    <h1>${formatMoney(amount)}</h1>
                </div>

                <div class="details">

                    <div class="detail">
                        <span>Member Name</span>
                        <strong>${escapeReceiptText(memberName)}</strong>
                    </div>

                    <div class="detail">
                        <span>Member ID</span>
                        <strong>${escapeReceiptText(memberId)}</strong>
                    </div>

                    <div class="detail">
                        <span>Email</span>
                        <strong>${escapeReceiptText(memberEmail)}</strong>
                    </div>

                    <div class="detail">
                        <span>Transaction Type</span>
                        <strong>${isDeposit ? "Deposit" : "Withdrawal"}</strong>
                    </div>

                    <div class="detail">
                        <span>Payment Method</span>
                        <strong>${escapeReceiptText(method)}</strong>
                    </div>

                    <div class="detail">
                        <span>Transaction Reference</span>
                        <strong>${escapeReceiptText(reference)}</strong>
                    </div>

                    <div class="detail">
                        <span>Date</span>
                        <strong>${escapeReceiptText(date)}</strong>
                    </div>

                    <div class="detail">
                        <span>Status</span>
                        <strong>Successful</strong>
                    </div>

                </div>

                <div class="footer">
                    Thank you for using Nexus Wealth Partners.
                    <br>
                    Keep this receipt for your records.
                </div>

                <button class="print-button" onclick="window.print()">
                    Print / Save Receipt
                </button>

            </div>
        </body>
        </html>
    `;

    receiptWindow.document.open();
    receiptWindow.document.write(receiptHTML);
    receiptWindow.document.close();
}


/* =========================================
   31. RECEIPT TEXT SECURITY
========================================= */

function escapeReceiptText(value) {

    return String(value ?? "").replace(
        /[&<>"']/g,
        character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]
    );
}


/* =========================================
   32. NEXUS CUSTOMER SUPPORT
========================================= */

let selectedSupportTicketId = null;
let supportEventsInitialized = false;


/* SUPPORT DATE FORMAT */

function formatSupportDate(value) {

    if (!value) return "Date unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Date unavailable";
    }

    return date.toLocaleString("en-GH", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}


/* SAFE ELEMENT CREATION */

function createSupportElement(tag, className, text) {

    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined && text !== null) {
        element.textContent = String(text);
    }

    return element;
}


/* VERIFY AUTHENTICATED USER */

async function getSupportUser() {

    const { data, error } =
        await nexusSupabase.auth.getUser();

    if (error) throw error;

    if (!data.user) {

        throw new Error(
            "Your session has expired. Please log in again."
        );
    }

    return data.user;
}


/* LOAD SUPPORT TICKETS */

async function loadSupportTickets() {

    const list = getElement("supportTicketList");

    if (!list) return [];

    list.replaceChildren(
        createSupportElement(
            "p",
            "",
            "Loading your reports..."
        )
    );

    try {

        await getSupportUser();

        const { data, error } = await nexusSupabase.rpc(
            "nexus_list_support_tickets",
            {
                p_limit: 100
            }
        );

        if (error) throw error;

        const tickets = data || [];

        list.replaceChildren();

        if (tickets.length === 0) {

            list.appendChild(
                createSupportElement(
                    "p",
                    "support-empty",
                    "You have not submitted any reports yet."
                )
            );

            return [];
        }

        tickets.forEach(ticket => {

            const card = createSupportElement(
                "article",
                "support-ticket-card"
            );

            const heading = createSupportElement(
                "h4",
                "",
                ticket.subject
            );

            const category = createSupportElement(
                "p",
                "support-ticket-category",
                "Category: " + ticket.category
            );

            const statusValue = String(
                ticket.status || "open"
            );

            const status = createSupportElement(
                "span",
                "support-status support-status-" + statusValue,
                statusValue.replaceAll("_", " ")
            );

            const date = createSupportElement(
                "small",
                "",
                "Last activity: " +
                formatSupportDate(ticket.last_message_at)
            );

            const openButton = createSupportElement(
                "button",
                "support-open-button",
                "Open Conversation"
            );

            openButton.type = "button";

            openButton.addEventListener("click", function() {

                openSupportConversation(ticket);

            });

            card.append(
                heading,
                category,
                status,
                date,
                openButton
            );

            list.appendChild(card);

        });

        return tickets;

    } catch (error) {

        console.error(
            "Support ticket loading error:",
            error
        );

        list.replaceChildren(
            createSupportElement(
                "p",
                "support-error",
                error.message ||
                "Unable to load your reports."
            )
        );

        throw error;
    }
}


/* SUBMIT NEW SUPPORT REPORT */

async function submitSupportTicket(event) {

    event.preventDefault();

    const form = getElement("supportTicketForm");
    const button = getElement("supportSubmitButton");

    const subject =
        getElement("supportSubject")?.value.trim();

    const category =
        getElement("supportCategory")?.value;

    const message =
        getElement("supportMessage")?.value.trim();

    if (
        !subject ||
        subject.length < 3 ||
        !category ||
        !message
    ) {

        showMessage(
            "Please enter a valid subject, category and message."
        );

        return;
    }

    if (message.length > 5000) {

        showMessage(
            "Your report message cannot exceed 5,000 characters."
        );

        return;
    }

    if (button) {

        button.disabled = true;
        button.textContent = "Submitting...";
    }

    try {

        await getSupportUser();

        const { data, error } = await nexusSupabase.rpc(
            "nexus_submit_support_ticket",
            {
                p_subject: subject,
                p_category: category,
                p_message: message
            }
        );

        if (error) throw error;

        if (!data || data.success !== true) {

            throw new Error(
                data?.message ||
                "Your report could not be submitted."
            );
        }

        form.reset();

        await loadSupportTickets();

        showMessage(
            "Your report has been submitted successfully. " +
            "Our support team can now review and reply to it."
        );

    } catch (error) {

        console.error(
            "Support submission error:",
            error
        );

        showMessage(
            error.message ||
            "Unable to submit your report."
        );

    } finally {

        if (button) {

            button.disabled = false;
            button.textContent = "Submit Report";
        }
    }
}


/* OPEN SUPPORT CONVERSATION */

async function openSupportConversation(ticket) {

    const conversation = getElement("supportConversation");

    const subject =
        getElement("supportConversationSubject");

    const status =
        getElement("supportConversationStatus");

    const messageList =
        getElement("supportMessageList");

    if (!conversation || !ticket) return;

    selectedSupportTicketId = ticket.ticket_id;

    if (subject) {
        subject.textContent = ticket.subject;
    }

    if (status) {

        status.textContent =
            "Status: " +
            String(ticket.status).replaceAll("_", " ");
    }

    conversation.hidden = false;

    if (messageList) {

        messageList.replaceChildren(
            createSupportElement(
                "p",
                "",
                "Loading conversation..."
            )
        );
    }

    await loadSupportMessages(
        ticket.ticket_id,
        ticket.status
    );

    conversation.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}



/* LOAD SUPPORT MESSAGES */

async function loadSupportMessages(ticketId, ticketStatus) {

    const messageList = getElement("supportMessageList");
    const replyForm = getElement("supportReplyForm");
    const closedNotice = getElement("supportReplyClosedNotice");
    const replyButton = getElement("supportReplyButton");

    if (!messageList || !ticketId) return;

    try {

        const { data, error } = await nexusSupabase.rpc(
            "nexus_list_support_messages",
            {
                p_ticket_id: ticketId
            }
        );

        if (error) throw error;

        const messages = data || [];

        messageList.replaceChildren();

        if (messages.length === 0) {

            messageList.appendChild(
                createSupportElement(
                    "p",
                    "support-empty",
                    "No messages yet. Send a reply to continue this conversation."
                )
            );
        }

        messages.forEach(message => {

            const role = String(
                message.sender_role || "customer"
            ).toLowerCase();

            const isCustomer = role === "customer";

            const item = createSupportElement(
                "article",
                "support-message " +
                (isCustomer
                    ? "support-message-customer"
                    : "support-message-staff")
            );

            const header = createSupportElement(
                "div",
                "support-message-header"
            );

            const senderInfo = createSupportElement(
                "div",
                "support-message-sender-info"
            );

            const sender = createSupportElement(
                "strong",
                "support-message-sender",
                message.sender_name || "Support Team"
            );

            const roleLabel = createSupportElement(
                "span",
                "support-message-role",
                role === "admin"
                    ? "Administrator"
                    : role === "teller"
                        ? "Support Staff"
                        : "You"
            );

            const date = createSupportElement(
                "time",
                "support-message-date",
                formatSupportDate(message.created_at)
            );

            const body = createSupportElement(
                "p",
                "support-message-body",
                message.message
            );

            senderInfo.append(sender, roleLabel);
            header.append(senderInfo, date);
            item.append(header, body);

            messageList.appendChild(item);

        });

        const isClosed = ticketStatus === "closed";

        if (replyForm) {
            replyForm.hidden = isClosed;
        }

        if (closedNotice) {
            closedNotice.hidden = !isClosed;
        }

        if (replyButton) {
            replyButton.disabled = isClosed;
        }

        const conversationStatus =
            getElement("supportConversationStatus");

        if (conversationStatus) {

            conversationStatus.textContent =
                "Status: " +
                String(ticketStatus || "open").replaceAll("_", " ");
        }

    } catch (error) {

        console.error(
            "Support conversation loading error:",
            error
        );

        messageList.replaceChildren(
            createSupportElement(
                "p",
                "support-error",
                error.message ||
                "Unable to load this conversation."
            )
        );
    }
}



/* SEND SUPPORT REPLY */

async function submitSupportReply(event) {

    event.preventDefault();

    const button =
        getElement("supportReplyButton");

    const messageInput =
        getElement("supportReplyMessage");

    const message = messageInput?.value.trim();

    if (!selectedSupportTicketId) {

        showMessage("Please open a report first.");

        return;
    }

    if (!message) {

        showMessage("Enter a message before sending.");

        return;
    }

    if (message.length > 5000) {

        showMessage(
            "Your reply cannot exceed 5,000 characters."
        );

        return;
    }

    if (button) {

        button.disabled = true;
        button.textContent = "Sending...";
    }

    try {

        await getSupportUser();

        const { data, error } = await nexusSupabase.rpc(
            "nexus_reply_support_ticket",
            {
                p_ticket_id: selectedSupportTicketId,
                p_message: message
            }
        );

        if (error) throw error;

        if (!data || data.success !== true) {

            throw new Error(
                data?.message ||
                "Your reply could not be sent."
            );
        }

        messageInput.value = "";

        const currentTicketId = selectedSupportTicketId;

        const tickets = await loadSupportTickets();

        const currentTicket = tickets.find(
            ticket =>
                ticket.ticket_id === currentTicketId
        );

        await loadSupportMessages(
            currentTicketId,
            currentTicket?.status || data.status || "open"
        );

    } catch (error) {

        console.error(
            "Support reply error:",
            error
        );

        showMessage(
            error.message ||
            "Unable to send your reply."
        );

    } finally {

        if (button) {

            button.disabled = false;
            button.textContent = "Send Reply";
        }
    }
}


/* INITIALIZE SUPPORT EVENTS */

function initializeNexusSupport() {

    if (supportEventsInitialized) return;

    const ticketForm =
        getElement("supportTicketForm");

    const replyForm =
        getElement("supportReplyForm");

    const refreshButton =
        getElement("refreshSupportTickets");

    const closeButton =
        getElement("closeSupportConversation");

    if (ticketForm) {

        ticketForm.addEventListener(
            "submit",
            submitSupportTicket
        );
    }

    if (replyForm) {

        replyForm.addEventListener(
            "submit",
            submitSupportReply
        );
    }

    if (refreshButton) {

        refreshButton.addEventListener(
            "click",
            loadSupportTickets
        );
    }

    if (closeButton) {

        closeButton.addEventListener(
            "click",
            function() {

                const conversation =
                    getElement("supportConversation");

                if (conversation) {
                    conversation.hidden = true;
                }

                selectedSupportTicketId = null;

            }
        );
    }

    supportEventsInitialized = true;
}


/* REFRESH SUPPORT SYSTEM */

async function refreshNexusSupport() {

    initializeNexusSupport();

    await loadSupportTickets();
}


/* =========================================
   33. START WEBSITE
========================================= */

initializeTransactionFilters();

initializeWebsite();


/* =========================================
   INITIALIZE WEBSITE
========================================= */

async function initializeWebsite() {

    try {

        const { data, error } =
            await nexusSupabase.auth.getSession();

        if (error) throw error;

        if (data.session?.user) {

            const user = data.session.user;

            await loadDashboard(user);

            await handleNexusPaymentCallback();

            await handleNexusPensionPaymentCallback();

        } else {

            const url = new URL(window.location.href);

            const reference =
                url.searchParams.get("reference") ||
                url.searchParams.get("trxref");

            const page = window.location.hash.toLowerCase();

            if (
                reference &&
                (
                    reference.startsWith("NEXUS_") ||
                    reference.startsWith("NWP-PEN-")
                )
            ) {

                showLogin();

                if (reference.startsWith("NWP-PEN-")) {

                    showMessage(
                        "Please log in to view your Pension payment status. " +
                        "Your Pension balance will update only after successful server-side Paystack verification."
                    );

                } else {

                    showMessage(
                        "Please log in to verify your Savings deposit and update your wallet."
                    );

                }

            } else if (page === "#register") {

                showRegistration();

            } else if (page === "#login") {

                showLogin();

            } else if (page === "#forgotpassword") {

                showForgotPassword();

            } else {

                showPublicHome();

            }

        }

    } catch (error) {

        console.error("Website initialization error:", error);

        showPublicHome();

    }
}



/* =========================================
   NEXUS FLOATING CUSTOMER SUPPORT BUTTON
========================================= */

const floatingSupportButton = document.getElementById(
    "floatingSupportButton"
);

if (floatingSupportButton) {

    floatingSupportButton.addEventListener("click", function () {

        const supportSection = document.getElementById("memberSupport");
        const memberDashboard = document.getElementById("memberDashboard");

        if (!supportSection || !memberDashboard) {
            return;
        }

        // Prevent access when the member is not logged in.
        if (
            window.getComputedStyle(memberDashboard).display === "none"
        ) {
            window.location.hash = "login";
            return;
        }

        // Open the support page on mobile.
        if (
            window.innerWidth <= 700 &&
            typeof setMobileDashboardView === "function"
        ) {
            setMobileDashboardView("support");
        } else {
            // Open the support section on desktop.
            supportSection.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }

    });

}


/* =========================================
   NEXUS PASSKEY / BIOMETRIC REGISTRATION
========================================= */

(function () {
    "use strict";

    const registerButton = document.getElementById(
        "nwpRegisterPasskey"
    );

    const statusElement = document.getElementById(
        "nwpPasskeyStatus"
    );

    const messageElement = document.getElementById(
        "nwpPasskeyMessage"
    );

    if (!registerButton || !statusElement || !messageElement) {
        console.log(
            "NEXUS: Passkey registration interface not found."
        );
        return;
    }

    function showMessage(message, isError = false) {
        messageElement.textContent = message;

        messageElement.style.color = isError
            ? "#c62828"
            : "#087443";
    }

    registerButton.addEventListener("click", async function () {

        if (registerButton.disabled) {
            return;
        }

        registerButton.disabled = true;
        registerButton.textContent = "Preparing registration...";

        showMessage("");

        try {

            // Confirm secure browser environment.
            if (!window.isSecureContext) {
                throw new Error(
                    "Passkey registration requires a secure HTTPS connection."
                );
            }

            // Confirm browser WebAuthn support.
            const webAuthn = window.SimpleWebAuthnBrowser;

            if (
                !webAuthn ||
                typeof webAuthn.startRegistration !== "function"
            ) {
                throw new Error(
                    "The passkey library could not load. Refresh the page and try again."
                );
            }

            if (
                typeof webAuthn.browserSupportsWebAuthn === "function" &&
                !webAuthn.browserSupportsWebAuthn()
            ) {
                throw new Error(
                    "Your browser does not support passkey authentication."
                );
            }

            // Confirm that the user is signed in.
            const {
                data: { session },
                error: sessionError
            } = await nexusSupabase.auth.getSession();

            if (sessionError || !session) {
                throw new Error(
                    "Your session has expired. Please sign in again."
                );
            }

            // Request registration options from Supabase.
            registerButton.textContent =
                "Preparing your device...";

            const {
                data: registrationData,
                error: registrationError
            } = await nexusSupabase.functions.invoke(
                "nexus-webauthn-register",
                {
                    headers: {
                        Authorization:
                            "Bearer " + session.access_token
                    }
                }
            );

            if (registrationError) {
                throw registrationError;
            }

            if (
                !registrationData ||
                registrationData.success !== true ||
                !registrationData.options
            ) {
                throw new Error(
                    registrationData?.error ||
                    "Unable to prepare passkey registration."
                );
            }

            // Ask the device to create a passkey.
            registerButton.textContent =
                "Waiting for device confirmation...";

            const attestationResponse =
                await webAuthn.startRegistration({
                    optionsJSON: registrationData.options
                });

            // Verify the device registration on the server.
            registerButton.textContent =
                "Verifying your device...";

            const {
                data: verificationData,
                error: verificationError
            } = await nexusSupabase.functions.invoke(
                "nexus-webauthn-verify-registration",
                {
                    body: {
                        response: attestationResponse
                    },
                    headers: {
                        Authorization:
                            "Bearer " + session.access_token
                    }
                }
            );

            if (verificationError) {
                throw verificationError;
            }

            if (
                !verificationData ||
                verificationData.success !== true ||
                verificationData.verified !== true
            ) {
                throw new Error(
                    verificationData?.error ||
                    "Your device could not be verified."
                );
            }

            // Registration completed successfully.
            statusElement.textContent =
                "Passkey successfully registered.";

            showMessage(
                "Your device has been registered successfully."
            );

            registerButton.textContent =
                "Device Registered";

        } catch (error) {

            console.error(
                "NEXUS passkey registration error:",
                error
            );

            showMessage(
                error.message ||
                "Registration failed. Please try again.",
                true
            );

            registerButton.disabled = false;

            registerButton.innerHTML =
                '<i class="fas fa-fingerprint" aria-hidden="true"></i> Register This Device';

        } finally {

            if (
                statusElement.textContent !==
                "Passkey successfully registered."
            ) {
                registerButton.disabled = false;
            }

        }

    });

    console.log(
        "NEXUS: Passkey registration initialized."
    );

})();
