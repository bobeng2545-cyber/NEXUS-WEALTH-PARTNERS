
/* =========================================================
   NEXUS WEALTH PARTNERS
   COMPLETE ADMINISTRATOR DASHBOARD
   DATABASE-VERIFIED CORRECTED VERSION
========================================================= */


/* =========================================================
   1. SUPABASE CONNECTION
========================================================= */

if (!window.supabase) {
    throw new Error("Supabase library not loaded.");
}

const SUPABASE_URL =
    "https://lzvtgxittsdhgjnfzdpk.supabase.co";

const SUPABASE_ANON_KEY =
    "sb_publishable_191rkqJFaFYGbZxZMAzFPQ_DyMa5wi0";

const nexusAdminSupabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);


async function verifyMyNexusPensionClassification() {
    const { data, error } = await nexusAdminSupabase.rpc(
        "admin_configure_nexus_pension_subaccounts",
        {
            p_account_id: "a9bffe52-65c2-4f6f-8ead-dfe7f22d3e64",
            p_member_sector: "formal",
            p_mandatory_scheme_status: "covered",
            p_note: "Administrator verified formal sector member with mandatory pension coverage."
        }
    );

    if (error) {
        console.error("Pension classification verification failed:", error);
        alert("Verification failed: " + error.message);
        return;
    }

    console.log("Pension verification result:", data);

    alert(
        data?.message ||
        "Pension classification verification completed. Check the result."
    );
}


/* =========================================================
   2. ADMINISTRATOR SETTINGS
========================================================= */

const AUTHORIZED_ADMIN_EMAIL =
    "bobeng2545@gmail.com";


/* =========================================================
   3. ELEMENT REFERENCES
========================================================= */

const adminLoginScreen =
    document.getElementById("adminLoginScreen");

const adminDashboard =
    document.getElementById("adminDashboard");

const adminLoginForm =
    document.getElementById("adminLoginForm");

const adminLoginButton =
    document.getElementById("adminLoginButton");

const adminLoginMessage =
    document.getElementById("adminLoginMessage");

const adminProfileEmail =
    document.getElementById("adminProfileEmail");

const adminLogoutButton =
    document.getElementById("adminLogoutButton");

const adminSidebar =
    document.getElementById("adminSidebar");

const sidebarToggle =
    document.getElementById("sidebarToggle");

const adminPageTitle =
    document.getElementById("adminPageTitle");

const refreshDepositsButton =
    document.getElementById("refreshDepositsButton");


/* =========================================================
   4. DASHBOARD PAGE TITLES
========================================================= */

const adminPageTitles = {
    overview: "Dashboard Overview",
    members: "Members Management",
    tellers: "Tellers Management",
    withdrawals: "Withdrawal Requests",
    deposits: "Deposits Management",
    transactions: "Transactions",
    trash: "Transaction Trash",
    savings: "Savings Management",
    pension: "Pension Management",
    "profit-interest": "Profit & Interest",
    reports: "Reports",
    notifications: "Notifications",
    refunds: "Refund Management",
    settings: "Platform Settings",
    support: "Customer Support"
};

/* =========================================================
   5. GENERAL HELPER FUNCTIONS
========================================================= */

function formatNexusAdminMoney(amount) {
    return new Intl.NumberFormat("en-GH", {
        style: "currency",
        currency: "GHS",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(amount) || 0);
}


function createAdminTableCell(value) {
    const cell = document.createElement("td");

    cell.textContent =
        value === null ||
        value === undefined ||
        value === ""
            ? "—"
            : String(value);

    return cell;
}


function showAdminTableMessage(
    tableId,
    columnCount,
    message
) {
    const table = document.getElementById(tableId);

    if (!table) return;

    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = columnCount;
    cell.className = "empty-table";
    cell.textContent = message;

    row.appendChild(cell);
    table.replaceChildren(row);
}


function formatAdminDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return new Intl.DateTimeFormat("en-GH", {
        timeZone: "Africa/Accra",
        day: "numeric",
        month: "short",
        year: "numeric"
    }).format(date);
}


function formatAdminDateTime(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    const formattedDate =
        new Intl.DateTimeFormat("en-GH", {
            timeZone: "Africa/Accra",
            day: "numeric",
            month: "short",
            year: "numeric"
        }).format(date);

    const formattedTime =
        new Intl.DateTimeFormat("en-GH", {
            timeZone: "Africa/Accra",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        }).format(date);

    return `${formattedDate}, ${formattedTime}`;
}


function getAdminMemberName(userId, profiles = []) {
    const profile = profiles.find(
        item => item.id === userId
    );

    return profile?.full_name ||
        profile?.member_id ||
        userId ||
        "Unknown Member";
}


function getAdminNumber(value) {
    const number = Number(value);

    return Number.isFinite(number)
        ? number
        : 0;
}


function normalizeAdminStatus(status) {
    return String(status || "unknown")
        .trim()
        .toLowerCase();
}


function getAdminPaymentMethodLabel(method) {
    const methodLabels = {
        mtn: "MTN Mobile Money",
        mtn_momo: "MTN Mobile Money",
        mtn_mobile_money: "MTN Mobile Money",
        telecel: "Telecel Cash",
        telecel_cash: "Telecel Cash",
        at: "AT Money",
        at_money: "AT Money",
        bank: "Bank Account",
        bank_transfer: "Bank Transfer",
        card: "Bank Card"
    };

    const key = String(method || "")
        .trim()
        .toLowerCase();

    return methodLabels[key] || method || "—";
}


function createAdminStatusCell(status) {
    const normalizedStatus =
        normalizeAdminStatus(status);

    const cell = createAdminTableCell(
        normalizedStatus.toUpperCase()
    );

    cell.className =
        "transaction-status status-" +
        normalizedStatus.replace(/[^a-z0-9_-]/g, "");

    return cell;
}


/*
   Parse withdrawal payment_details.

   Confirmed database type:
   withdrawal_requests.payment_details = TEXT

   Supported examples:
   Account Name: John Doe | Account Number: 0240000000
   John Doe | 0240000000
   0240000000

   The original value is never interpreted as HTML.
*/

function parseAdminWithdrawalPaymentDetails(value) {
    const raw = String(value || "").trim();

    if (!raw) {
        return {
            accountName: "",
            accountNumber: ""
        };
    }

    const accountNameMatch = raw.match(
        /Account Name\s*:\s*(.*?)(?=\s*\|\s*Account Number\s*:|$)/i
    );

    const accountNumberMatch = raw.match(
        /Account Number\s*:\s*(.*)$/i
    );

    if (accountNameMatch || accountNumberMatch) {
        return {
            accountName: accountNameMatch
                ? accountNameMatch[1].trim()
                : "",
            accountNumber: accountNumberMatch
                ? accountNumberMatch[1].trim()
                : ""
        };
    }

    const parts = raw.split("|").map(part => part.trim());

    if (parts.length >= 2) {
        return {
            accountName: parts[0],
            accountNumber: parts.slice(1).join(" | ")
        };
    }

    return {
        accountName: "",
        accountNumber: raw
    };
}



/* =========================================================
   6. DASHBOARD CACHES AND LOADING STATE
========================================================= */

let adminProfilesCache = [];

let adminWalletsCache = [];

let adminDepositsCache = [];

let adminWithdrawalsCache = [];

// Pension ledger transaction cache
let adminPensionTransactionsCache = [];

let adminTellersCache = [];


let adminDepositsAvailable = true;

let currentAdminUserId = null;


/*
   These promises prevent overlapping refreshes from
   silently discarding a refresh requested during loading.
*/

let adminDashboardLoadPromise = null;

let adminDashboardRefreshRequested = false;

let adminTellersLoadPromise = null;

let adminTellersRefreshRequested = false;



/* =========================================================
   7. WALLET BALANCE DISPLAY
========================================================= */

/*
   Always display the actual database wallet balance.

   Never deduct withdrawal amounts again in JavaScript.
*/

function getMemberDisplayBalance(wallet) {
    return getAdminNumber(wallet?.balance);
}


/* =========================================================
   8. SHOW ADMIN LOGIN
========================================================= */

function showAdminLogin() {
    if (adminLoginScreen) {
        adminLoginScreen.hidden = false;
    }

    if (adminDashboard) {
        adminDashboard.hidden = true;
    }

    if (adminLoginForm) {
        adminLoginForm.reset();
    }

    if (adminLoginMessage) {
        adminLoginMessage.textContent = "";
    }

    currentAdminUserId = null;
}





/* =========================================================
   9. ADMIN PAGE NAVIGATION
   COMPLETE CORRECTED VERSION
========================================================= */


/* =========================================================
   9.1 PAGE NAVIGATION FUNCTION
========================================================= */

function showAdminPage(pageName) {

    // Validate page name
    if (!pageName || typeof pageName !== "string") {
        console.error("Invalid admin page name:", pageName);
        return;
    }

    // Find requested page
    const selectedPage = document.getElementById(
        "page-" + pageName
    );

    // Stop if page does not exist
    if (!selectedPage) {
        console.error(
            "Admin page not found:",
            "page-" + pageName
        );
        return;
    }

    // Remove active class from all pages
    document.querySelectorAll(".admin-page")
        .forEach(page => {
            page.classList.remove("active");
        });

    // Remove active class from all navigation links
    document.querySelectorAll(".admin-nav-link")
        .forEach(link => {
            link.classList.remove("active");
        });

    // Activate selected page
    selectedPage.classList.add("active");

    // Activate selected navigation link
    const activeLink = document.querySelector(
        '.admin-nav-link[data-page="' + pageName + '"]'
    );

    if (activeLink) {
        activeLink.classList.add("active");
    }

    // Update dashboard page title
    if (
        typeof adminPageTitle !== "undefined" &&
        adminPageTitle
    ) {
        adminPageTitle.textContent =
            typeof adminPageTitles !== "undefined"
                ? adminPageTitles[pageName] || "Admin Dashboard"
                : "Admin Dashboard";
    }

    // Close sidebar after navigation
    if (
        typeof adminSidebar !== "undefined" &&
        adminSidebar
    ) {
        adminSidebar.classList.remove("open");
    }

    // Load data required by the selected page
    switch (pageName) {

        case "trash":

            if (typeof loadAdminTrash === "function") {
                Promise.resolve()
                    .then(() => loadAdminTrash())
                    .catch(error => {
                        console.error(
                            "Failed to load deposit trash:",
                            error
                        );
                    });
            }

            break;


        case "support":

            if (
                typeof loadAdminSupportTickets === "function"
            ) {
                Promise.resolve()
                    .then(() => loadAdminSupportTickets())
                    .catch(error => {
                        console.error(
                            "Failed to load customer support tickets:",
                            error
                        );
                    });
            }

            break;


        case "tellers":

            if (typeof loadAdminTellers === "function") {
                Promise.resolve()
                    .then(() => loadAdminTellers())
                    .catch(error => {
                        console.error(
                            "Failed to load tellers:",
                            error
                        );
                    });
            }

            break;


        case "notifications":

            if (typeof loadAdminNotifications === "function") {
                Promise.resolve()
                    .then(() => loadAdminNotifications())
                    .catch(error => {
                        console.error(
                            "Failed to load admin notifications:",
                            error
                        );
                    });
            }

            break;


        case "reports":

            if (
                typeof renderNexusAdminReports === "function"
            ) {
                Promise.resolve()
                    .then(() => renderNexusAdminReports())
                    .catch(error => {
                        console.error(
                            "Failed to render admin reports:",
                            error
                        );
                    });
            }

            break;

          case "pension":

    if (typeof loadAdminPensionDashboard === "function") {
        Promise.resolve()
            .then(() => loadAdminPensionDashboard())
            .catch(error => {
                console.error(
                    "Failed to load pension management:",
                    error
                );
            });
    }

    break;


        case "refunds":

            if (
                typeof loadAdminRefundRequests === "function"
            ) {
                Promise.resolve()
                    .then(() => loadAdminRefundRequests())
                    .catch(error => {
                        console.error(
                            "Failed to load refund requests:",
                            error
                        );
                    });
            }

            break;
    }
}


/* =========================================================
   9.2 NAVIGATION CLICK EVENTS
   REGISTER ONLY ONCE
========================================================= */

document.querySelectorAll(".admin-nav-link[data-page]")
    .forEach(button => {

        button.addEventListener("click", function(event) {

            event.preventDefault();

            const selectedPageName = this.dataset.page;

            if (!selectedPageName) {
                console.error(
                    "Navigation link has no data-page attribute:",
                    this
                );
                return;
            }

            showAdminPage(selectedPageName);

        });

    });


/* =========================================================
   END OF SECTION 9
========================================================= */




/* =========================================================
   10. MOBILE SIDEBAR
========================================================= */

if (sidebarToggle && adminSidebar) {
    sidebarToggle.addEventListener("click", function() {
        adminSidebar.classList.toggle("open");
    });
}


/* =========================================================
   11. DASHBOARD DATE
========================================================= */

function updateAdminDate() {
    const dateElement =
        document.getElementById("dashboardDate");

    if (!dateElement) return;

    dateElement.textContent =
        new Intl.DateTimeFormat("en-GH", {
            timeZone: "Africa/Accra",
            weekday: "short",
            day: "numeric",
            month: "long",
            year: "numeric"
        }).format(new Date());
}

updateAdminDate();


/* =========================================================
   12. GLOBAL FINANCIAL DATE FILTER
   TIME ZONE: AFRICA/ACCRA
========================================================= */

let adminDateFilterState = {
    preset: "this_month",
    from: "",
    to: ""
};

const adminDateRangeSelect =
    document.getElementById("adminDateRange");

const adminDateFromInput =
    document.getElementById("adminDateFrom");

const adminDateToInput =
    document.getElementById("adminDateTo");

const applyAdminDateFilterButton =
    document.getElementById("applyAdminDateFilter");

const resetAdminDateFilterButton =
    document.getElementById("resetAdminDateFilter");

const adminDateFilterSummary =
    document.getElementById("adminDateFilterSummary");

const adminDateFilterMessage =
    document.getElementById("adminDateFilterMessage");


function getAdminGhanaDateKey(value = new Date()) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Accra",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(date);

    const values = {};

    parts.forEach(part => {
        values[part.type] = part.value;
    });

    return `${values.year}-${values.month}-${values.day}`;
}


function getAdminGhanaToday() {
    return getAdminGhanaDateKey(new Date());
}


function shiftAdminDateKey(dateKey, numberOfDays) {
    const [year, month, day] =
        dateKey.split("-").map(Number);

    const date = new Date(
        Date.UTC(year, month - 1, day)
    );

    date.setUTCDate(
        date.getUTCDate() + numberOfDays
    );

    return [
        date.getUTCFullYear(),
        String(date.getUTCMonth() + 1).padStart(2, "0"),
        String(date.getUTCDate()).padStart(2, "0")
    ].join("-");
}


function formatAdminDateKey(dateKey) {
    if (!dateKey) return "";

    const [year, month, day] =
        dateKey.split("-").map(Number);

    const date = new Date(
        Date.UTC(year, month - 1, day, 12)
    );

    return new Intl.DateTimeFormat("en-GH", {
        timeZone: "Africa/Accra",
        day: "numeric",
        month: "short",
        year: "numeric"
    }).format(date);
}


function getAdminFinancialDate(record, type) {
    if (!record) return null;

    const status = normalizeAdminStatus(record.status);

    if (type === "deposit") {
        if (status === "successful") {
            return record.paid_at || record.created_at;
        }

        return record.created_at;
    }

    if (type === "withdrawal") {
        if (status === "completed") {
            return record.completed_at || record.created_at;
        }

        return record.created_at;
    }

    if (type === "pension") {
        return record.created_at;
    }

    return record.created_at;
}


function isAdminRecordWithinDateRange(record, type) {
    const financialDate =
        getAdminFinancialDate(record, type);

    if (!financialDate) return false;

    const recordDate =
        getAdminGhanaDateKey(financialDate);

    if (!recordDate) return false;

    const { from, to } = adminDateFilterState;

    if (from && recordDate < from) {
        return false;
    }

    if (to && recordDate > to) {
        return false;
    }

    return true;
}


function getAdminFilteredDeposits() {
    return adminDepositsCache.filter(deposit =>
        isAdminRecordWithinDateRange(
            deposit,
            "deposit"
        )
    );
}


function getAdminFilteredWithdrawals() {
    return adminWithdrawalsCache.filter(withdrawal =>
        isAdminRecordWithinDateRange(
            withdrawal,
            "withdrawal"
        )
    );
}

function getAdminFilteredPensionTransactions() {
    return adminPensionTransactionsCache.filter(transaction =>
        isAdminRecordWithinDateRange(
            transaction,
            "pension"
        )
    );
}


function setAdminQuickDateRange(preset) {
    const today = getAdminGhanaToday();

    const [year, month, day] =
        today.split("-").map(Number);

    let from = "";
    let to = today;

    if (preset === "today") {
        from = today;

    } else if (preset === "yesterday") {
        from = shiftAdminDateKey(today, -1);
        to = from;

    } else if (preset === "this_week") {
        const date = new Date(
            Date.UTC(year, month - 1, day)
        );

        const weekday = date.getUTCDay();

        const daysSinceMonday =
            weekday === 0 ? 6 : weekday - 1;

        from = shiftAdminDateKey(
            today,
            -daysSinceMonday
        );

    } else if (preset === "this_month") {
        from =
            `${year}-${String(month).padStart(2, "0")}-01`;

    } else if (preset === "this_year") {
        from = `${year}-01-01`;

    } else if (preset === "all_time") {
        from = "";
        to = "";

    } else {
        return;
    }

    adminDateFilterState = {
        preset,
        from,
        to
    };

    if (adminDateFromInput) {
        adminDateFromInput.value = from;
    }

    if (adminDateToInput) {
        adminDateToInput.value = to;
    }

    if (adminDateFilterMessage) {
        adminDateFilterMessage.textContent = "";
    }

    renderAdminDateFilteredDashboard();
   renderNexusAdminReports();
}


function applyAdminCustomDateRange() {
    const from =
        adminDateFromInput?.value || "";

    const to =
        adminDateToInput?.value || "";

    if (!from || !to) {
        if (adminDateFilterMessage) {
            adminDateFilterMessage.textContent =
                "Please select both the From Date and To Date.";
        }
        return;
    }

    if (from > to) {
        if (adminDateFilterMessage) {
            adminDateFilterMessage.textContent =
                "The From Date cannot be later than the To Date.";
        }
        return;
    }

    adminDateFilterState = {
        preset: "custom",
        from,
        to
    };

    if (adminDateRangeSelect) {
        adminDateRangeSelect.value = "custom";
    }

    if (adminDateFilterMessage) {
        adminDateFilterMessage.textContent = "";
    }

    renderAdminDateFilteredDashboard();
}


function updateAdminDateFilterSummary() {
    if (!adminDateFilterSummary) return;

    const { preset, from, to } =
        adminDateFilterState;

    const labels = {
        today: "Today",
        yesterday: "Yesterday",
        this_week: "This Week",
        this_month: "This Month",
        this_year: "This Year",
        all_time: "All Time"
    };

    if (preset === "custom") {
        adminDateFilterSummary.textContent =
            `${formatAdminDateKey(from)} – ${formatAdminDateKey(to)}`;
        return;
    }

    adminDateFilterSummary.textContent =
        labels[preset] || "Selected Period";
}


/* =========================================================
   13. MEMBER TOTALS
========================================================= */

function getSuccessfulDepositsForMember(
    userId,
    deposits = []
) {
    return deposits
        .filter(deposit =>
            deposit.user_id === userId &&
            normalizeAdminStatus(deposit.status) === "successful"
        )
        .reduce((total, deposit) => {
            return total + getAdminNumber(deposit.amount);
        }, 0);
}


function getCompletedWithdrawalsForMember(
    userId,
    withdrawals = []
) {
    return withdrawals
        .filter(request =>
            request.user_id === userId &&
            normalizeAdminStatus(request.status) === "completed"
        )
        .reduce((total, request) => {
            return total + getAdminNumber(request.amount);
        }, 0);
}


/* =========================================================
   14. MEMBER SEARCH AND DIRECTORY
========================================================= */

function displayAdminMembers(profiles = []) {
    const table =
        document.getElementById("membersTable");

    if (!table) return;

    const searchInput =
        document.getElementById("memberSearchInput");

    const searchTerm = String(
        searchInput?.value || ""
    ).trim().toLowerCase();

    const filteredProfiles = profiles.filter(profile => {
        const searchableValues = [
            profile.member_id,
            profile.full_name,
            profile.email,
            profile.phone
        ];

        return searchableValues.some(value =>
            String(value || "")
                .toLowerCase()
                .includes(searchTerm)
        );
    });

    const resultsLabel =
        document.getElementById("memberSearchResults");

    if (resultsLabel) {
        resultsLabel.textContent =
            searchTerm
                ? `${filteredProfiles.length} matching member(s) found.`
                : `${profiles.length} registered member(s).`;
    }

    const totalElement =
        document.getElementById("memberManagementTotal");

    if (totalElement) {
        totalElement.textContent =
            profiles.length.toLocaleString("en-GH");
    }

    const walletTotalElement =
        document.getElementById("memberManagementWallets");

    if (walletTotalElement) {
        const totalWallets = adminWalletsCache.reduce(
            (sum, wallet) =>
                sum + getMemberDisplayBalance(wallet),
            0
        );

        walletTotalElement.textContent =
            formatNexusAdminMoney(totalWallets);
    }

    if (!filteredProfiles.length) {
        showAdminTableMessage(
            "membersTable",
            7,
            searchTerm
                ? "No members match your search."
                : "No registered members found."
        );
        return;
    }

    table.replaceChildren();

    filteredProfiles.forEach(profile => {
        const row = document.createElement("tr");

        row.appendChild(
            createAdminTableCell(profile.member_id)
        );

        row.appendChild(
            createAdminTableCell(profile.full_name)
        );

        row.appendChild(
            createAdminTableCell(profile.email)
        );

        row.appendChild(
            createAdminTableCell(profile.phone)
        );

        row.appendChild(
            createAdminTableCell(
                formatAdminDate(profile.created_at)
            )
        );

        const normalizedStatus =
            normalizeAdminStatus(profile.status);

        const statusCell =
            document.createElement("td");

        const statusLabel =
            document.createElement("span");

        statusLabel.className =
            "member-status " +
            (
                ["active", "suspended", "pending"]
                    .includes(normalizedStatus)
                    ? normalizedStatus
                    : "unknown"
            );

        statusLabel.textContent =
            profile.status || "Unknown";

        statusCell.appendChild(statusLabel);
        row.appendChild(statusCell);

        const actionCell =
            document.createElement("td");

        const viewButton =
            document.createElement("button");

        viewButton.type = "button";
        viewButton.className = "view-member-button";
        viewButton.textContent = "View Profile";

        viewButton.addEventListener("click", () => {
            openAdminMemberProfile(profile.id);
        });

        actionCell.appendChild(viewButton);
        row.appendChild(actionCell);

        table.appendChild(row);
    });
}


const memberSearchInput =
    document.getElementById("memberSearchInput");

const clearMemberSearch =
    document.getElementById("clearMemberSearch");

if (memberSearchInput) {
    memberSearchInput.addEventListener("input", () => {
        displayAdminMembers(adminProfilesCache);
    });
}

if (clearMemberSearch) {
    clearMemberSearch.addEventListener("click", () => {
        if (memberSearchInput) {
            memberSearchInput.value = "";
        }

        displayAdminMembers(adminProfilesCache);
        memberSearchInput?.focus();
    });
}


/* =========================================================
   15. MEMBER PROFILE MODAL
========================================================= */

const memberProfileModal =
    document.getElementById("memberProfileModal");

const suspendMemberButton =
    document.getElementById("suspendMemberButton");

const activateMemberButton =
    document.getElementById("activateMemberButton");


function updateMemberAccountActionButtons(profile) {
    if (!suspendMemberButton || !activateMemberButton) {
        return;
    }

    suspendMemberButton.hidden = true;
    activateMemberButton.hidden = true;

    suspendMemberButton.disabled = false;
    activateMemberButton.disabled = false;

    if (!profile) return;

    if (
        profile.id === currentAdminUserId ||
        String(profile.email || "").toLowerCase() ===
            AUTHORIZED_ADMIN_EMAIL
    ) {
        return;
    }

    const status =
        normalizeAdminStatus(profile.status);

    if (status === "active") {
        suspendMemberButton.hidden = false;
    } else if (status === "suspended") {
        activateMemberButton.hidden = false;
    }
}


function openAdminMemberProfile(userId) {
    const profile = adminProfilesCache.find(
        item => item.id === userId
    );

    if (!profile) {
        alert("Member information could not be found.");
        return;
    }

    const wallet = adminWalletsCache.find(
        item => item.user_id === userId
    );

    const balance =
        getMemberDisplayBalance(wallet);

    const filteredDeposits =
        getAdminFilteredDeposits();

    const filteredWithdrawals =
        getAdminFilteredWithdrawals();

    const successfulDeposits =
        getSuccessfulDepositsForMember(
            userId,
            filteredDeposits
        );

    const completedWithdrawals =
        getCompletedWithdrawalsForMember(
            userId,
            filteredWithdrawals
        );

    const setProfileValue = (elementId, value) => {
        const element =
            document.getElementById(elementId);

        if (element) {
            element.textContent =
                value === null ||
                value === undefined ||
                value === ""
                    ? "—"
                    : String(value);
        }
    };

    setProfileValue("profileMemberId", profile.member_id);
    setProfileValue("profileMemberName", profile.full_name);
    setProfileValue("profileMemberEmail", profile.email);
    setProfileValue("profileMemberPhone", profile.phone);

    setProfileValue(
        "profileMemberJoined",
        formatAdminDateTime(profile.created_at)
    );

    setProfileValue(
        "profileMemberStatus",
        profile.status || "Unknown"
    );

    setProfileValue(
        "profileWalletBalance",
        formatNexusAdminMoney(balance)
    );

    setProfileValue(
        "profileWalletDeposits",
        adminDepositsAvailable
            ? formatNexusAdminMoney(successfulDeposits)
            : "Unavailable"
    );

    setProfileValue(
        "profileWalletWithdrawals",
        formatNexusAdminMoney(completedWithdrawals)
    );

    if (memberProfileModal) {
        memberProfileModal.dataset.memberId = userId;
        memberProfileModal.hidden = false;
        document.body.style.overflow = "hidden";
    }

    updateMemberAccountActionButtons(profile);

    displayAdminMemberTransactions(userId);
}


function displayAdminMemberTransactions(userId) {
    const table =
        document.getElementById("memberProfileTransactions");

    if (!table) return;

    const memberTransactions = [];

    const deposits =
        getAdminFilteredDeposits();

    const withdrawals =
        getAdminFilteredWithdrawals();

    if (adminDepositsAvailable) {
        deposits
            .filter(deposit => deposit.user_id === userId)
            .forEach(deposit => {
                memberTransactions.push({
                    reference: deposit.reference || deposit.id,
                    type: "Deposit",
                    amount: deposit.amount,
                    status: deposit.status,
                    created_at: getAdminFinancialDate(
                        deposit,
                        "deposit"
                    )
                });
            });
    }

    withdrawals
        .filter(withdrawal => withdrawal.user_id === userId)
        .forEach(withdrawal => {
            memberTransactions.push({
                reference:
                    "WDR-" +
                    String(withdrawal.id).slice(0, 8),
                type: "Withdrawal",
                amount: withdrawal.amount,
                status: withdrawal.status,
                created_at: getAdminFinancialDate(
                    withdrawal,
                    "withdrawal"
                )
            });
        });

    memberTransactions.sort((a, b) => {
        return new Date(b.created_at || 0) -
            new Date(a.created_at || 0);
    });

    if (!memberTransactions.length) {
        showAdminTableMessage(
            "memberProfileTransactions",
            5,
            adminDepositsAvailable
                ? "No transactions found for this member in the selected period."
                : "Deposit history is currently unavailable."
        );
        return;
    }

    table.replaceChildren();

    memberTransactions.forEach(transaction => {
        const row = document.createElement("tr");

        row.appendChild(
            createAdminTableCell(transaction.reference)
        );

        const typeCell =
            createAdminTableCell(transaction.type);

        typeCell.className =
            transaction.type === "Deposit"
                ? "transaction-type deposit"
                : "transaction-type withdrawal";

        row.appendChild(typeCell);

        row.appendChild(
            createAdminTableCell(
                formatNexusAdminMoney(transaction.amount)
            )
        );

        row.appendChild(
            createAdminStatusCell(transaction.status)
        );

        row.appendChild(
            createAdminTableCell(
                formatAdminDateTime(transaction.created_at)
            )
        );

        table.appendChild(row);
    });
}



/* =========================================================
   16. UPDATE MEMBER ACCOUNT STATUS
   OPTIONAL REASON + DATABASE AUDIT LOG
========================================================= */

async function updateNexusMemberStatus(newStatus) {

    const selectedMemberId =
        memberProfileModal?.dataset.memberId;

    const profile = adminProfilesCache.find(
        member => member.id === selectedMemberId
    );

    if (!profile) {
        alert("Member information could not be found.");
        return;
    }

    if (!["Active", "Suspended"].includes(newStatus)) {
        alert("Invalid account status.");
        return;
    }

    if (
        profile.id === currentAdminUserId ||
        String(profile.email || "").toLowerCase() ===
            AUTHORIZED_ADMIN_EMAIL
    ) {
        alert("Administrator accounts cannot be changed here.");
        return;
    }

    const action =
        newStatus === "Suspended"
            ? "suspend"
            : "activate";

    const confirmed = window.confirm(
        newStatus === "Suspended"
            ? `Are you sure you want to suspend ${profile.full_name || "this member"}?`
            : `Are you sure you want to activate ${profile.full_name || "this member"}?`
    );

    if (!confirmed) return;

    // Reason is optional.
    const reasonInput = window.prompt(
        `Enter an optional reason for ${action}ing this member.\n\nLeave blank if no reason is required.`
    );

    // Cancel means cancel the entire operation.
    if (reasonInput === null) return;

    const reason = reasonInput.trim();

    if (reason.length > 500) {
        alert("Reason cannot exceed 500 characters.");
        return;
    }

    const button =
        newStatus === "Suspended"
            ? suspendMemberButton
            : activateMemberButton;

    const originalText =
        button?.textContent || "";

    if (button) {
        button.disabled = true;
        button.textContent = "Updating...";
    }

    try {

        const { data, error } =
            await nexusAdminSupabase.rpc(
                "admin_update_member_status",
                {
                    p_user_id: profile.id,
                    p_new_status: newStatus,
                    p_reason: reason || null
                }
            );

        if (error) throw error;

        if (!data || data.success !== true) {
            throw new Error(
                data?.message ||
                "The member account status could not be updated."
            );
        }

        // Update local member record.
        profile.status = newStatus;

        // Refresh member directory.
        displayAdminMembers(adminProfilesCache);

        // Refresh open member profile.
        openAdminMemberProfile(profile.id);

        alert(
            data.message ||
            `Member account ${newStatus.toLowerCase()} successfully.`
        );

    } catch (error) {

        console.error(
            "Member account status update error:",
            error
        );

        alert(
            error.message ||
            "Unable to update the member account."
        );

    } finally {

        if (button) {
            button.disabled = false;
            button.textContent = originalText;
        }

    }
}


// SUSPEND MEMBER BUTTON
if (suspendMemberButton) {
    suspendMemberButton.addEventListener(
        "click",
        () => updateNexusMemberStatus("Suspended")
    );
}


// ACTIVATE MEMBER BUTTON
if (activateMemberButton) {
    activateMemberButton.addEventListener(
        "click",
        () => updateNexusMemberStatus("Active")
    );
}


/* =========================================================
   17. CLOSE MEMBER PROFILE MODAL
========================================================= */

function closeAdminMemberProfile() {
    if (memberProfileModal) {
        memberProfileModal.hidden = true;
        delete memberProfileModal.dataset.memberId;
    }

    document.body.style.overflow = "";

    if (suspendMemberButton) {
        suspendMemberButton.hidden = true;
        suspendMemberButton.disabled = false;
    }

    if (activateMemberButton) {
        activateMemberButton.hidden = true;
        activateMemberButton.disabled = false;
    }
}


const closeMemberProfile =
    document.getElementById("closeMemberProfile");

const closeMemberProfileFooter =
    document.getElementById("closeMemberProfileFooter");

if (closeMemberProfile) {
    closeMemberProfile.addEventListener(
        "click",
        closeAdminMemberProfile
    );
}

if (closeMemberProfileFooter) {
    closeMemberProfileFooter.addEventListener(
        "click",
        closeAdminMemberProfile
    );
}

if (memberProfileModal) {
    memberProfileModal.addEventListener(
        "click",
        event => {
            if (event.target === memberProfileModal) {
                closeAdminMemberProfile();
            }
        }
    );
}

document.addEventListener("keydown", event => {
    if (
        event.key === "Escape" &&
        memberProfileModal &&
        !memberProfileModal.hidden
    ) {
        closeAdminMemberProfile();
    }
});


/* =========================================================
   18. DISPLAY WITHDRAWAL REQUESTS
========================================================= */

function displayAdminWithdrawals(
    withdrawals = [],
    profiles = []
) {
    const table =
        document.getElementById("withdrawalsTable");

    const recentTable =
        document.getElementById("recentWithdrawalsTable");

    const sortedWithdrawals = [...withdrawals].sort(
        (a, b) => {
            return new Date(
                getAdminFinancialDate(b, "withdrawal") || 0
            ) - new Date(
                getAdminFinancialDate(a, "withdrawal") || 0
            );
        }
    );

    if (table) table.replaceChildren();
    if (recentTable) recentTable.replaceChildren();

    if (!sortedWithdrawals.length) {
        showAdminTableMessage(
            "withdrawalsTable",
            8,
            "No withdrawal requests found in the selected period."
        );

        showAdminTableMessage(
            "recentWithdrawalsTable",
            5,
            "No withdrawal requests found in the selected period."
        );

        return;
    }

    sortedWithdrawals.forEach((request, index) => {
        const memberName = getAdminMemberName(
            request.user_id,
            profiles
        );

        const requestId =
            String(request.id).slice(0, 8);

        const row = document.createElement("tr");

        row.appendChild(
            createAdminTableCell(requestId)
        );

        row.appendChild(
            createAdminTableCell(memberName)
        );

        row.appendChild(
            createAdminTableCell(
                formatNexusAdminMoney(request.amount)
            )
        );

        row.appendChild(
            createAdminTableCell(
                getAdminPaymentMethodLabel(
                    request.withdrawal_method
                )
            )
        );

        /* Recipient account information */

        const paymentDetailsCell =
            document.createElement("td");

        const parsedDetails =
            parseAdminWithdrawalPaymentDetails(
                request.payment_details
            );

        const accountNameLine =
            document.createElement("div");

        accountNameLine.textContent =
            "Account Name: " +
            (parsedDetails.accountName || "—");

        const accountNumberLine =
            document.createElement("div");

        accountNumberLine.textContent =
            "Account Number: " +
            (parsedDetails.accountNumber || "—");

        paymentDetailsCell.appendChild(accountNameLine);
        paymentDetailsCell.appendChild(accountNumberLine);

        paymentDetailsCell.className =
            "withdrawal-payment-details";

        row.appendChild(paymentDetailsCell);

        row.appendChild(
            createAdminStatusCell(request.status)
        );

        /* Withdrawal actions */

        const actionCell =
            document.createElement("td");

        const status =
            normalizeAdminStatus(request.status);

        if (status === "pending" || status === "processing") {
            if (status === "pending") {
                const processButton =
                    document.createElement("button");

                processButton.type = "button";
                processButton.textContent = "Process";
                processButton.className =
                    "admin-action-button";

                processButton.addEventListener("click", () => {
                    reviewNexusWithdrawal(
                        request.id,
                        "processing",
                        processButton
                    );
                });

                actionCell.appendChild(processButton);
            }

            const rejectButton =
                document.createElement("button");

            rejectButton.type = "button";
            rejectButton.textContent = "Reject";
            rejectButton.className =
                "admin-action-button reject";

            rejectButton.addEventListener("click", () => {
                reviewNexusWithdrawal(
                    request.id,
                    "rejected",
                    rejectButton
                );
            });

            actionCell.appendChild(rejectButton);

        } else {
            actionCell.textContent = "No action";
        }

        row.appendChild(actionCell);

        const dateTimeCell =
            createAdminTableCell(
                formatAdminDateTime(
                    getAdminFinancialDate(
                        request,
                        "withdrawal"
                    )
                )
            );

        dateTimeCell.className =
            "withdrawal-date-time";

        if (request.created_at) {
            const requestDate =
                new Date(request.created_at);

            if (!Number.isNaN(requestDate.getTime())) {
                dateTimeCell.title =
                    requestDate.toISOString();
            }
        }

        row.appendChild(dateTimeCell);

        if (table) {
            table.appendChild(row);
        }

        /* Recent withdrawals */

        if (index < 5 && recentTable) {
            const recentRow =
                document.createElement("tr");

            recentRow.appendChild(
                createAdminTableCell(requestId)
            );

            recentRow.appendChild(
                createAdminTableCell(memberName)
            );

            recentRow.appendChild(
                createAdminTableCell(
                    formatNexusAdminMoney(request.amount)
                )
            );

            recentRow.appendChild(
                createAdminTableCell(
                    getAdminPaymentMethodLabel(
                        request.withdrawal_method
                    )
                )
            );

            recentRow.appendChild(
                createAdminTableCell(
                    String(request.status || "").toUpperCase()
                )
            );

            recentTable.appendChild(recentRow);
        }
    });
}


/* =========================================================
   18.1 REVIEW NEXUS WITHDRAWAL
========================================================= */

async function reviewNexusWithdrawal(
    requestId,
    action,
    button
) {
    if (!requestId) {
        alert("Withdrawal request ID is missing.");
        return;
    }

    if (!["processing", "rejected"].includes(action)) {
        alert("Invalid withdrawal action.");
        return;
    }

    if (action === "rejected") {
        const confirmed = window.confirm(
            "Are you sure you want to reject this withdrawal request?"
        );

        if (!confirmed) return;
    }

    if (!nexusAdminSupabase) {
        alert("Admin database connection is unavailable.");
        return;
    }

    const originalText = button
        ? button.textContent
        : "";

    try {
        if (button) {
            button.disabled = true;
            button.textContent = "Please wait...";
        }

        const { data, error } =
            await nexusAdminSupabase.rpc(
                "admin_review_withdrawal",
                {
                    p_request_id: requestId,
                    p_action: action
                }
            );

        if (error) {
            throw error;
        }

        alert(
            action === "processing"
                ? "Withdrawal request moved to processing."
                : "Withdrawal request rejected successfully."
        );

        window.location.reload();

    } catch (error) {
        console.error(
            "Withdrawal review error:",
            error
        );

        alert(
            error.message ||
            "Unable to update the withdrawal request."
        );

        if (button) {
            button.disabled = false;
            button.textContent = originalText;
        }
    }
}


/* =========================================================
   19. DISPLAY SAVINGS DATA
========================================================= */

function displayAdminSavings(
    wallets = [],
    profiles = [],
    deposits = [],
    withdrawals = [],
    depositsAvailable = true
) {
    const table =
        document.getElementById("savingsTable");

    if (!table) return;

    if (!wallets.length) {
        showAdminTableMessage(
            "savingsTable",
            5,
            "No wallet records found."
        );
        return;
    }

    table.replaceChildren();

    wallets.forEach(wallet => {
        const row = document.createElement("tr");

        const memberProfile = profiles.find(
            profile => profile.id === wallet.user_id
        );

        row.appendChild(
            createAdminTableCell(
                memberProfile?.member_id
            )
        );

        row.appendChild(
            createAdminTableCell(
                getAdminMemberName(
                    wallet.user_id,
                    profiles
                )
            )
        );

        row.appendChild(
            createAdminTableCell(
                formatNexusAdminMoney(
                    getMemberDisplayBalance(wallet)
                )
            )
        );

        row.appendChild(
            createAdminTableCell(
                depositsAvailable
                    ? formatNexusAdminMoney(
                        getSuccessfulDepositsForMember(
                            wallet.user_id,
                            deposits
                        )
                    )
                    : "Unavailable"
            )
        );

        row.appendChild(
            createAdminTableCell(
                formatNexusAdminMoney(
                    getCompletedWithdrawalsForMember(
                        wallet.user_id,
                        withdrawals
                    )
                )
            )
        );

        table.appendChild(row);
    });
}


/* =========================================================
   20. SECURE ADMIN DEPOSIT VERIFICATION
========================================================= */

async function verifyNexusDeposit(depositId, button) {
    if (!depositId) {
        alert("Deposit ID is missing.");
        return;
    }

    const confirmed = window.confirm(
        "Verify this deposit directly with Paystack and credit the member's wallet only if payment is confirmed?"
    );

    if (!confirmed) return;

    const originalText =
        button?.textContent || "Verify";

    if (button) {
        button.disabled = true;
        button.textContent = "Verifying...";
    }

    try {
        const { data, error } =
            await nexusAdminSupabase.functions.invoke(
                "nexus-admin-verify-deposit",
                {
                    body: {
                        deposit_id: depositId
                    }
                }
            );

        if (error) {
            let details = "";

            try {
                const response = error.context;

                if (
                    response &&
                    typeof response.json === "function"
                ) {
                    const result = await response.json();
                    details = result.message || "";
                }
            } catch (_) {
                // Retain original error.
            }

            throw new Error(
                details ||
                error.message ||
                "Could not contact the verification service."
            );
        }

        if (!data || data.success !== true) {
            throw new Error(
                data?.message ||
                "Deposit verification was unsuccessful."
            );
        }

        alert(
            data.already_processed
                ? "This deposit was already credited. No additional credit was made."
                : "Deposit verified successfully. The member's wallet has been credited."
        );

        await loadAdminDashboardData();

    } catch (error) {
        console.error(
            "Nexus deposit verification error:",
            error
        );

        alert(
            error.message ||
            "Deposit verification failed. Please try again."
        );

    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = originalText;
        }
    }
}



/* =========================================================
   21. DISPLAY DEPOSIT RECORDS
   SAVINGS DEPOSITS + PENSION CONTRIBUTIONS
========================================================= */

function displayAdminDeposits(
    deposits = [],
    profiles = [],
    pensionTransactions = []
) {
    const table =
        document.getElementById("depositsTable");

    if (!table) return;


    /* =====================================================
       21.1 PREPARE SAVINGS DEPOSITS
    ===================================================== */

    const combinedDeposits = deposits.map(deposit => ({
        ...deposit,
        is_pension_transaction: false,
        display_user_id: deposit.user_id,
        display_payment_method: deposit.payment_method,
        display_payment_phone: deposit.payment_phone || "",
        display_date: getAdminFinancialDate(
            deposit,
            "deposit"
        )
    }));


    /* =====================================================
       21.2 ADD PENSION CONTRIBUTIONS
    ===================================================== */

    pensionTransactions
        .filter(transaction =>
            String(transaction.direction || "")
                .trim()
                .toLowerCase() === "credit"
        )
        .forEach(transaction => {

            combinedDeposits.push({
                id: transaction.id,

                reference: transaction.reference,

                amount: transaction.amount,

                status: "Posted",

                created_at: transaction.created_at,

                is_pension_transaction: true,

                display_user_id:
                    transaction.member_user_id,

                display_payment_method:
                    "Pension Ledger",

                display_payment_phone: "",

                display_date: transaction.created_at
            });

        });


    /* =====================================================
       21.3 SORT ALL DEPOSITS BY DATE
    ===================================================== */

    const sortedDeposits =
        [...combinedDeposits].sort((a, b) => {

            return new Date(b.display_date || 0) -
                new Date(a.display_date || 0);

        });


    if (!sortedDeposits.length) {

        showAdminTableMessage(
            "depositsTable",
            8,
            "No deposit transactions found in the selected period."
        );

        return;
    }


    /* =====================================================
       21.4 RENDER DEPOSIT TABLE
    ===================================================== */

    table.replaceChildren();

    sortedDeposits.forEach(deposit => {

        const row = document.createElement("tr");


        /* REFERENCE */

        row.appendChild(
            createAdminTableCell(
                deposit.reference || deposit.id
            )
        );


        /* MEMBER */

        row.appendChild(
            createAdminTableCell(
                getAdminMemberName(
                    deposit.display_user_id,
                    profiles
                )
            )
        );


        /* AMOUNT */

        row.appendChild(
            createAdminTableCell(
                formatNexusAdminMoney(deposit.amount)
            )
        );


        /* PAYMENT METHOD */

        row.appendChild(
            createAdminTableCell(
                deposit.display_payment_method === "Pension Ledger"
                    ? "Pension Ledger"
                    : getAdminPaymentMethodLabel(
                        deposit.display_payment_method
                    )
            )
        );


        /* PAYMENT PHONE */

        row.appendChild(
            createAdminTableCell(
                deposit.display_payment_phone
            )
        );


        /* STATUS */

        row.appendChild(
            createAdminStatusCell(deposit.status)
        );


        /* DATE */

        row.appendChild(
            createAdminTableCell(
                formatAdminDateTime(
                    deposit.display_date
                )
            )
        );


        /* =================================================
           21.5 TRANSACTION ACTIONS
        ================================================= */

        const actionCell =
            document.createElement("td");


        if (deposit.is_pension_transaction) {

            // Pension ledger entries are read-only here.
            actionCell.textContent = "Ledger Entry";

        } else {

            const status =
                normalizeAdminStatus(deposit.status);


            if (status === "pending") {

                const verifyButton =
                    document.createElement("button");

                verifyButton.type = "button";

                verifyButton.textContent =
                    "Verify Deposit";

                verifyButton.className =
                    "admin-action-button";

                verifyButton.addEventListener("click", () => {

                    verifyNexusDeposit(
                        deposit.id,
                        verifyButton
                    );

                });

                actionCell.appendChild(verifyButton);


            } else if (status === "successful") {

                const creditedLabel =
                    document.createElement("span");

                creditedLabel.textContent =
                    "Credited";

                actionCell.appendChild(creditedLabel);


            } else {

                actionCell.textContent =
                    "No action";

            }


            /* DELETE SAVINGS DEPOSIT */

            const deleteButton =
                document.createElement("button");

            deleteButton.type = "button";

            deleteButton.textContent = "Delete";

            deleteButton.className =
                "admin-action-button reject";

            deleteButton.style.marginLeft = "6px";

            deleteButton.addEventListener("click", () => {

                moveDepositToTrash(
                    deposit.id,
                    deleteButton
                );

            });

            actionCell.appendChild(deleteButton);

        }


        row.appendChild(actionCell);

        table.appendChild(row);

    });


    console.log(
        "Admin deposits displayed:",
        {
            savingsDeposits: deposits.length,

            pensionContributions:
                pensionTransactions.filter(transaction =>
                    String(transaction.direction || "")
                        .trim()
                        .toLowerCase() === "credit"
                ).length,

            total: sortedDeposits.length
        }
    );

}



/* =========================================================
   22. UPDATE DEPOSIT STATISTICS
========================================================= */

function updateAdminDepositStatistics(
    deposits = [],
    depositsAvailable = true
) {
    const pendingElement =
        document.getElementById("adminPendingDeposits");

    const successfulElement =
        document.getElementById("adminSuccessfulDeposits");

    const failedElement =
        document.getElementById("adminFailedDeposits");

    const totalElement =
        document.getElementById("adminDepositTotal");

    const badge =
        document.getElementById("pendingDepositBadge");

    if (!depositsAvailable) {
        if (pendingElement) pendingElement.textContent = "—";
        if (successfulElement) successfulElement.textContent = "—";
        if (failedElement) failedElement.textContent = "—";
        if (totalElement) totalElement.textContent = "Unavailable";
        if (badge) badge.hidden = true;
        return;
    }

    const pendingDeposits =
        deposits.filter(deposit =>
            normalizeAdminStatus(deposit.status) === "pending"
        );

    const successfulDeposits =
        deposits.filter(deposit =>
            normalizeAdminStatus(deposit.status) === "successful"
        );

    const failedDeposits =
        deposits.filter(deposit =>
            normalizeAdminStatus(deposit.status) === "failed"
        );

    const successfulTotal =
        successfulDeposits.reduce((total, deposit) => {
            return total + getAdminNumber(deposit.amount);
        }, 0);

    if (pendingElement) {
        pendingElement.textContent =
            pendingDeposits.length.toLocaleString("en-GH");
    }

    if (successfulElement) {
        successfulElement.textContent =
            successfulDeposits.length.toLocaleString("en-GH");
    }

    if (failedElement) {
        failedElement.textContent =
            failedDeposits.length.toLocaleString("en-GH");
    }

    if (totalElement) {
        totalElement.textContent =
            formatNexusAdminMoney(successfulTotal);
    }

    if (badge) {
        badge.textContent = pendingDeposits.length;
        badge.hidden = pendingDeposits.length === 0;
    }
}


        
/* =========================================================
   23. REVERSE FINANCIAL TRANSACTION
   PAYSTACK REFUNDS + TELLER DEPOSIT REVERSALS
   + WITHDRAWAL CANCELLATION
========================================================= */

async function reverseNexusTransaction(
   transactionType,
   transactionId,
   amount,
   button,
   paymentMethod
) {
   const cleanType = String(transactionType || "")
      .trim()
      .toLowerCase();
   
   const cleanId = String(transactionId || "").trim();
   
   const cleanPaymentMethod = String(paymentMethod || "")
      .trim()
      .toLowerCase();
   
   /* 1. VALIDATE */
   
   if (
      !["deposit", "withdrawal"].includes(cleanType) ||
      !cleanId
   ) {
      alert("The transaction details are invalid.");
      return;
   }
   
   if (button?.disabled) return;
   
   if (
      cleanType === "deposit" &&
      !["mtn", "teller_mobile_money"].includes(cleanPaymentMethod)
   ) {
      alert(
         "The deposit payment method is missing or unsupported.\n\n" +
         "No reversal has been attempted."
      );
      return;
   }
   
   const amountText = formatNexusAdminMoney(amount);
   
   /* 2. CONFIRM ACTION */
   
   let confirmationMessage;
   
   if (cleanType === "withdrawal") {
      confirmationMessage =
         "CANCEL PENDING WITHDRAWAL\n\n" +
         "Amount: " + amountText + "\n\n" +
         "Only pending withdrawals can be cancelled.\n\n" +
         "Reserved withdrawal funds will be restored to the member's wallet.\n" +
         "No external payout will be made.\n\n" +
         "Do you want to continue?";
   } else if (cleanPaymentMethod === "teller_mobile_money") {
      confirmationMessage =
         "TELLER MOBILE MONEY DEPOSIT REVERSAL\n\n" +
         "Amount: " + amountText + "\n\n" +
         "The member's wallet will be debited.\n" +
         "The deposit will be marked REVERSED.\n" +
         "A permanent reversal audit record will be created.\n" +
         "The original teller audit record will be preserved.\n\n" +
         "This is an internal wallet reversal, not a Paystack refund.\n\n" +
         "Do you want to continue?";
   } else {
      confirmationMessage =
         "PAYSTACK DEPOSIT REFUND\n\n" +
         "Amount: " + amountText + "\n\n" +
         "The member's wallet will be debited.\n" +
         "A refund request will be submitted to Paystack.\n" +
         "The deposit will only be marked REVERSED after Paystack confirms processing.\n" +
         "If Paystack confirms failure, the server handles wallet restoration.\n\n" +
         "A refund request does not mean the money has already reached the member.\n\n" +
         "Do you want to continue?";
   }
   
   if (!window.confirm(confirmationMessage)) {
      return;
   }
   
   /* 3. DISABLE BUTTON */
   
   const originalButtonText = button?.textContent || "";
   
   if (button) {
      button.disabled = true;
      
      if (cleanType === "withdrawal") {
         button.textContent = "Cancelling...";
      } else if (cleanPaymentMethod === "teller_mobile_money") {
         button.textContent = "Reversing...";
      } else {
         button.textContent = "Requesting Refund...";
      }
   }
   
   try {
      
      /* 4. TELLER MOBILE MONEY DEPOSIT REVERSAL */
      
      if (
         cleanType === "deposit" &&
         cleanPaymentMethod === "teller_mobile_money"
      ) {
         const { data, error } = await nexusAdminSupabase.rpc(
            "admin_reverse_teller_deposit",
            {
               p_deposit_id: cleanId
            }
         );

         console.log("TELLER STATUS RPC RESPONSE:", {
            data,
            error
         });
         
         if (error) throw error;
         
         if (!data || data.success !== true) {
            throw new Error(
               data?.message ||
               "The teller deposit reversal was not completed."
            );
         }
         
         alert(
            "TELLER DEPOSIT REVERSED SUCCESSFULLY\n\n" +
            "Amount: " + amountText + "\n\n" +
            (data.message || "The reversal has been recorded.")
         );
      }
         
         /* 5. PAYSTACK MTN DEPOSIT REFUND */
      
      else if (
         cleanType === "deposit" &&
         cleanPaymentMethod === "mtn"
      ) {
         const { data, error } =
            await nexusAdminSupabase.functions.invoke(
               "nexus-initiate-refund",
               {
                  body: {
                     deposit_id: cleanId,
                     reason: "Administrator initiated Paystack deposit refund"
                  }
               }
            );
         
         if (error) {
            console.error("Paystack refund invocation error:", error);
            
            alert(
               "REFUND RESPONSE NOT CONFIRMED\n\n" +
               "The server response could not be confirmed.\n\n" +
               "The refund may still exist. Check Supabase and Paystack before trying again."
            );
            
            return;
         }
         
         if (!data || typeof data !== "object") {
            alert(
               "NO VALID REFUND RESPONSE RECEIVED\n\n" +
               "Check Supabase and Paystack before trying again."
            );
            
            return;
         }
         
         const refundStatus = String(
            data.status ||
            data.refund_status ||
            data.refund?.status ||
            ""
         )
            .trim()
            .toLowerCase()
            .replace(/-/g, "_");
         
         const refundReference = String(
            data.refund_reference ||
            data.reference ||
            data.refund?.paystack_refund_reference ||
            ""
         ).trim();
         
         const refundMessage = String(
            data.message ||
            data.refund?.message ||
            ""
         ).trim();
         
         const referenceText = refundReference
            ? "\n\nRefund Reference: " + refundReference
            : "";
         
         if (
            refundStatus === "processed" &&
            data.success === true
         ) {
            alert(
               "PAYSTACK REFUND PROCESSED\n\n" +
               "Paystack reports that the refund has been processed.\n\n" +
               "Amount: " + amountText +
               referenceText +
               "\n\nThe database reversal process has been completed."
            );
         } else if (refundStatus === "failed") {
            alert(
               "PAYSTACK REFUND FAILED\n\n" +
               (refundMessage || "Paystack reports that the refund failed.") +
               "\n\nVerify wallet restoration before taking further action." +
               referenceText
            );
         } else if (refundStatus === "pending") {
            alert(
               "REFUND PENDING\n\n" +
               "Amount: " + amountText +
               "\n\nPaystack has a pending refund request.\n" +
               "The deposit has not yet been confirmed as reversed.\n\n" +
               "Do not submit another refund request." +
               referenceText
            );
         } else if (refundStatus === "processing") {
            alert(
               "REFUND PROCESSING\n\n" +
               "Paystack is processing the refund.\n\n" +
               "The refund is not yet confirmed as completed.\n" +
               "Do not submit another refund request." +
               referenceText
            );
         } else if (refundStatus === "needs_attention") {
            alert(
               "REFUND NEEDS ATTENTION\n\n" +
               (refundMessage || "Paystack requires additional action.") +
               "\n\nCheck the refund request and Paystack Dashboard." +
               referenceText
            );
         } else if (
            refundStatus === "initiating" ||
            data.outcome_uncertain === true
         ) {
            alert(
               "REFUND STATUS NOT YET CONFIRMED\n\n" +
               (refundMessage || "The refund request is being reconciled.") +
               "\n\nCheck Supabase and Paystack before taking further action." +
               referenceText
            );
         } else {
            console.error("Unexpected refund response:", data);
            
            alert(
               "REFUND STATUS UNKNOWN\n\n" +
               (refundMessage || "The server returned an unexpected response.") +
               "\n\nDo not assume the refund has been completed. Check Supabase and Paystack."
            );
         }
      }
         
         /* 6. WITHDRAWAL CANCELLATION */
      
      else if (cleanType === "withdrawal") {
         const { data, error } = await nexusAdminSupabase.rpc(
            "admin_reverse_nexus_transaction",
            {
               p_transaction_type: "withdrawal",
               p_transaction_id: cleanId,
               p_reason: "Administrator cancelled pending withdrawal"
            }
         );
         
         if (error) throw error;
         
         if (!data || data.success !== true) {
            throw new Error(
               data?.message ||
               "The withdrawal cancellation was not completed."
            );
         }
         
         alert(
            data.message ||
            "Pending withdrawal cancelled successfully."
         );
      }
      
      /* 7. REFRESH ADMIN DASHBOARD */
      
      try {
         await loadAdminDashboardData();
      } catch (refreshError) {
         console.error(
            "Admin dashboard refresh error:",
            refreshError
         );
         
         alert(
            "The transaction response was received, but the dashboard could not refresh.\n\n" +
            "Refresh the admin dashboard manually and verify the transaction status."
         );
      }
   } catch (error) {
      console.error(
         "Nexus transaction reversal error:",
         error
      );
      
      alert(
         error?.message ||
         "Unable to process this transaction. Check its status before trying again."
      );
   
   } finally {
      if (button) {
         button.disabled = false;
         button.textContent = originalButtonText;
      }
   }
}



/* =========================================================
   24. DISPLAY ALL FINANCIAL TRANSACTIONS
========================================================= */


function displayAdminTransactions(
    deposits = [],
    withdrawals = [],
    profiles = [],
    pensionTransactions = []
) {
    const table =
        document.getElementById("transactionsTable");

    if (!table) {
        console.error(
            "The transactionsTable element was not found."
        );
        return;
    }

    const parentTable = table.closest("table");

    if (parentTable) {
        let thead = parentTable.querySelector("thead");

        if (!thead) {
            thead = document.createElement("thead");
            parentTable.prepend(thead);
        }

        const headingRow = document.createElement("tr");

        [
            "Transaction Reference",
            "Member",
            "Transaction Type",
            "Amount",
            "Payment Method",
            "Status",
            "Date & Time",
            "Actions"
        ].forEach(heading => {
            const th = document.createElement("th");
            th.textContent = heading;
            headingRow.appendChild(th);
        });

        thead.replaceChildren(headingRow);
    }

    const transactions = [];

    deposits.forEach(deposit => {
        transactions.push({
            id: deposit.id,
            reference: deposit.reference,
            user_id: deposit.user_id,
            type: "Deposit",
            amount: deposit.amount,
            payment_method: deposit.payment_method,
            status: deposit.status,
            created_at: getAdminFinancialDate(
                deposit,
                "deposit"
            ),
            is_pension_transaction: false
        });
    });

    withdrawals.forEach(withdrawal => {
        transactions.push({
            id: withdrawal.id,
            reference:
                "WDR-" + String(withdrawal.id).slice(0, 8),
            user_id: withdrawal.user_id,
            type: "Withdrawal",
            amount: withdrawal.amount,
            payment_method: withdrawal.withdrawal_method,
            status: withdrawal.status,
            created_at: getAdminFinancialDate(
                withdrawal,
                "withdrawal"
            ),
            is_pension_transaction: false
        });
    });

    pensionTransactions.forEach(transaction => {
        transactions.push({
            id: transaction.id,
            reference: transaction.reference,
            user_id: transaction.member_user_id,
            type:
                transaction.direction === "credit"
                    ? "Pension Contribution"
                    : transaction.direction === "debit"
                        ? "Pension Withdrawal"
                        : "Pension Transaction",
            amount: transaction.amount,
            payment_method: "Pension Ledger",
            status: "Posted",
            created_at: transaction.created_at,
            is_pension_transaction: true
        });
    });

    transactions.sort((a, b) => {
        return new Date(b.created_at || 0) -
            new Date(a.created_at || 0);
    });

    if (!transactions.length) {
        showAdminTableMessage(
            "transactionsTable",
            8,
            "No financial transactions found in the selected period."
        );
        return;
    }

    table.replaceChildren();

    transactions.forEach(transaction => {
        const row = document.createElement("tr");

        row.appendChild(
            createAdminTableCell(
                transaction.reference || transaction.id
            )
        );

        row.appendChild(
            createAdminTableCell(
                getAdminMemberName(
                    transaction.user_id,
                    profiles
                )
            )
        );

        const typeCell = createAdminTableCell(
            transaction.type
        );

        typeCell.className =
            transaction.type === "Deposit" ||
            transaction.type === "Pension Contribution"
                ? "transaction-type deposit"
                : "transaction-type withdrawal";

        row.appendChild(typeCell);

        row.appendChild(
            createAdminTableCell(
                formatNexusAdminMoney(transaction.amount)
            )
        );

        row.appendChild(
            createAdminTableCell(
                transaction.payment_method
            )
        );

        row.appendChild(
            createAdminStatusCell(transaction.status)
        );

        row.appendChild(
            createAdminTableCell(
                formatAdminDateTime(transaction.created_at)
            )
        );

        const actionCell = document.createElement("td");

        if (transaction.is_pension_transaction) {
            actionCell.textContent = "Ledger Entry";
        } else {
            const normalizedStatus =
                normalizeAdminStatus(transaction.status);

            const isDeposit =
                transaction.type === "Deposit";

            const canReverseDeposit =
                isDeposit &&
                normalizedStatus === "successful";

            const canCancelWithdrawal =
                !isDeposit &&
                normalizedStatus === "pending";

            if (canReverseDeposit || canCancelWithdrawal) {
                const actionButton =
                    document.createElement("button");

                actionButton.type = "button";
                actionButton.className =
                    "admin-action-button reject";

                actionButton.textContent = isDeposit
                    ? "Reverse Deposit"
                    : "Cancel Withdrawal";

                actionButton.addEventListener("click", () => {
                    reverseNexusTransaction(
                        isDeposit ? "deposit" : "withdrawal",
                        transaction.id,
                        transaction.amount,
                        actionButton,
                        transaction.payment_method
                    );
                });

                actionCell.appendChild(actionButton);

            } else if (
                !isDeposit &&
                ["processing", "completed"].includes(normalizedStatus)
            ) {
                actionCell.textContent =
                    "Payout verification required";

            } else {
                actionCell.textContent = "No action";
            }
        }

        row.appendChild(actionCell);
        table.appendChild(row);
    });

    console.log(
        "Admin financial transactions displayed:",
        {
            deposits: deposits.length,
            withdrawals: withdrawals.length,
            pensionTransactions: pensionTransactions.length,
            total: transactions.length
        }
    );
}



/* =========================================================
   25. RENDER DATE-FILTERED FINANCIAL DASHBOARD
========================================================= */

function renderAdminDateFilteredDashboard() {
    const deposits =
        getAdminFilteredDeposits();

    const withdrawals =
        getAdminFilteredWithdrawals();

    const profiles =
        adminProfilesCache;

    const pensionTransactions =
       getAdminFilteredPensionTransactions();

    updateAdminDateFilterSummary();

    const successfulDeposits =
        deposits.filter(deposit =>
            normalizeAdminStatus(deposit.status) === "successful"
        );

    const totalDeposits =
        successfulDeposits.reduce((total, deposit) => {
            return total + getAdminNumber(deposit.amount);
        }, 0);

    const totalDepositsElement =
        document.getElementById("totalDeposits");

    if (totalDepositsElement) {
        totalDepositsElement.textContent =
            adminDepositsAvailable
                ? formatNexusAdminMoney(totalDeposits)
                : "Unavailable";
    }

    const completedWithdrawals =
        withdrawals.filter(withdrawal =>
            normalizeAdminStatus(withdrawal.status) === "completed"
        );

    const totalWithdrawals =
        completedWithdrawals.reduce((total, withdrawal) => {
            return total + getAdminNumber(withdrawal.amount);
        }, 0);

    const totalWithdrawalsElement =
        document.getElementById("totalWithdrawals");

    if (totalWithdrawalsElement) {
        totalWithdrawalsElement.textContent =
            formatNexusAdminMoney(totalWithdrawals);
    }

    const pending =
        withdrawals.filter(withdrawal =>
            normalizeAdminStatus(withdrawal.status) === "pending"
        ).length;

    const processing =
        withdrawals.filter(withdrawal =>
            normalizeAdminStatus(withdrawal.status) === "processing"
        ).length;

    const completed = completedWithdrawals.length;

    const pendingElement =
        document.getElementById("overviewPendingWithdrawals");

    const processingElement =
        document.getElementById("overviewProcessingWithdrawals");

    const completedElement =
        document.getElementById("overviewCompletedWithdrawals");

    if (pendingElement) pendingElement.textContent = pending;
    if (processingElement) processingElement.textContent = processing;
    if (completedElement) completedElement.textContent = completed;

    const withdrawalBadge =
        document.getElementById("pendingWithdrawalBadge");

    if (withdrawalBadge) {
        withdrawalBadge.textContent = pending;
        withdrawalBadge.hidden = pending === 0;
    }

    displayAdminWithdrawals(
        withdrawals,
        profiles
    );

    displayAdminSavings(
        adminWalletsCache,
        profiles,
        deposits,
        withdrawals,
        adminDepositsAvailable
    );

    if (adminDepositsAvailable) {
        displayAdminDeposits(
            deposits,
            profiles,
            pensionTransactions
        );
    } else {
        showAdminTableMessage(
            "depositsTable",
            8,
            "Deposit records are currently unavailable."
        );
    }

    updateAdminDepositStatistics(
        deposits,
        adminDepositsAvailable
    );

    displayAdminTransactions(
        deposits,
        withdrawals,
        profiles,
        pensionTransactions
    );

    const openModal =
        document.getElementById("memberProfileModal");

    if (
        openModal &&
        !openModal.hidden &&
        openModal.dataset.memberId
    ) {
        openAdminMemberProfile(
            openModal.dataset.memberId
        );
    }
}


/* Date filter events */

if (adminDateRangeSelect) {
    adminDateRangeSelect.addEventListener(
        "change",
        function() {
            const preset = this.value;

            if (preset === "custom") {
                if (adminDateFilterMessage) {
                    adminDateFilterMessage.textContent =
                        "Choose your From Date and To Date, then click Apply Filter.";
                }
                return;
            }

            setAdminQuickDateRange(preset);
        }
    );
}

if (applyAdminDateFilterButton) {
    applyAdminDateFilterButton.addEventListener(
        "click",
        applyAdminCustomDateRange
    );
}

if (resetAdminDateFilterButton) {
    resetAdminDateFilterButton.addEventListener(
        "click",
        function() {
            if (adminDateRangeSelect) {
                adminDateRangeSelect.value = "this_month";
            }

            setAdminQuickDateRange("this_month");
        }
    );
}

setAdminQuickDateRange("this_month");


/* =========================================================
   26. ADMINISTRATOR LOGIN
========================================================= */

if (adminLoginForm) {
    adminLoginForm.addEventListener(
        "submit",
        async function(event) {
            event.preventDefault();

            const email = document
                .getElementById("adminEmail")
                ?.value.trim().toLowerCase();

            const password = document
                .getElementById("adminPassword")
                ?.value;

            if (!email || !password) {
                if (adminLoginMessage) {
                    adminLoginMessage.textContent =
                        "Enter your administrator email and password.";
                }
                return;
            }

            if (email !== AUTHORIZED_ADMIN_EMAIL) {
                if (adminLoginMessage) {
                    adminLoginMessage.textContent =
                        "This email is not authorized for administrator access.";
                }
                return;
            }

            if (adminLoginButton) {
                adminLoginButton.disabled = true;
                adminLoginButton.textContent = "Signing In...";
            }

            if (adminLoginMessage) {
                adminLoginMessage.textContent = "";
            }

            try {
                const { data, error } =
                    await nexusAdminSupabase.auth
                        .signInWithPassword({
                            email,
                            password
                        });

                if (error) throw error;

                if (!data.user) {
                    throw new Error(
                        "Unable to verify your account."
                    );
                }

                const authenticatedEmail =
                    (data.user.email || "")
                        .trim()
                        .toLowerCase();

                if (
                    authenticatedEmail !==
                    AUTHORIZED_ADMIN_EMAIL
                ) {
                    await nexusAdminSupabase.auth.signOut();

                    throw new Error(
                        "This account is not authorized to access the admin dashboard."
                    );
                }

                await showAdminDashboard(
                    authenticatedEmail
                );

                console.log(
                    "Administrator authenticated successfully."
                );

            } catch (error) {
                console.error(
                    "Administrator login error:",
                    error
                );

                if (adminLoginMessage) {
                    adminLoginMessage.textContent =
                        error.message ||
                        "Login failed. Please check your details.";
                }

            } finally {
                if (adminLoginButton) {
                    adminLoginButton.disabled = false;
                    adminLoginButton.textContent =
                        "Sign In to Dashboard";
                }
            }
        }
    );
}


/* =========================================================
   27. SHOW ADMIN DASHBOARD
========================================================= */

async function showAdminDashboard(email) {
    console.log(
        "Verifying Nexus administrator..."
    );

    if (adminLoginScreen) {
        adminLoginScreen.hidden = false;
    }

    if (adminDashboard) {
        adminDashboard.hidden = true;
    }

    const { data, error } =
        await nexusAdminSupabase.rpc(
            "is_nexus_admin"
        );

    if (error) {
        console.error(
            "Administrator verification failed:",
            error
        );

        throw new Error(
            "Supabase administrator verification failed: " +
            error.message
        );
    }

    if (data !== true) {
        await nexusAdminSupabase.auth.signOut();
        showAdminLogin();

        throw new Error(
            "Your account is not registered as an authorized administrator."
        );
    }

    const {
        data: adminUserData,
        error: adminUserError
    } = await nexusAdminSupabase.auth.getUser();

    if (adminUserError || !adminUserData.user) {
        throw new Error(
            "Could not verify the administrator account."
        );
    }

    currentAdminUserId =
        adminUserData.user.id;

    if (adminLoginScreen) {
        adminLoginScreen.hidden = true;
    }

    if (adminDashboard) {
        adminDashboard.hidden = false;
    }

    if (adminProfileEmail) {
        adminProfileEmail.textContent = email;
    }

    showAdminPage("overview");

    try {
        await loadAdminDashboardData();

    } catch (error) {
        console.error(
            "Dashboard data loading error:",
            error
        );

        alert(
            "Dashboard opened, but some records could not load: " +
            error.message
        );
    }
}


/* =========================================================
   28. CHECK EXISTING LOGIN SESSION
========================================================= */

async function checkAdminSession() {
    try {
        const { data, error } =
            await nexusAdminSupabase.auth.getSession();

        if (error) throw error;

        const user = data.session?.user;

        if (!user) {
            showAdminLogin();
            return;
        }

        const email =
            (user.email || "")
                .trim()
                .toLowerCase();

        if (email !== AUTHORIZED_ADMIN_EMAIL) {
            await nexusAdminSupabase.auth.signOut();
            showAdminLogin();
            return;
        }

        await showAdminDashboard(email);

    } catch (error) {
        console.error(
            "Admin session error:",
            error
        );

        showAdminLogin();
    }
}


/* =========================================================
   29. ADMIN SIGN OUT
========================================================= */

if (adminLogoutButton) {
    adminLogoutButton.addEventListener(
        "click",
        async function() {
            const confirmed = window.confirm(
                "Are you sure you want to sign out?"
            );

            if (!confirmed) return;

            adminLogoutButton.disabled = true;

            try {
                const { error } =
                    await nexusAdminSupabase.auth.signOut();

                if (error) throw error;

                showAdminLogin();

            } catch (error) {
                console.error(
                    "Admin logout error:",
                    error
                );

                alert(
                    "Unable to sign out. Please try again."
                );

            } finally {
                adminLogoutButton.disabled = false;
            }
        }
    );
}


nexusAdminSupabase.auth.onAuthStateChange(
    (event) => {
        if (event === "SIGNED_OUT") {
            showAdminLogin();
        }
    }
);


/* =========================================================
   30. ADMIN WITHDRAWAL REVIEW
========================================================= */

async function reviewNexusWithdrawal(
    requestId,
    action,
    button
) {
    if (
        !["processing", "rejected"].includes(action)
    ) {
        alert("Invalid withdrawal action.");
        return;
    }

    const confirmationMessage =
        action === "rejected"
            ? "Are you sure you want to reject this withdrawal?\n\nThe database function will change the request status. It will not deduct or refund wallet funds."
            : "Are you sure you want to move this withdrawal to processing?\n\nThe member must have an Active account.";

    if (!window.confirm(confirmationMessage)) {
        return;
    }

    const originalText =
        button?.textContent || "";

    if (button) {
        button.disabled = true;
        button.textContent = "Updating...";
    }

    try {
        const { data, error } =
            await nexusAdminSupabase.rpc(
                "admin_review_withdrawal",
                {
                    p_request_id: requestId,
                    p_action: action
                }
            );

        if (error) throw error;

        if (!data || data.success !== true) {
            throw new Error(
                data?.message ||
                "Withdrawal update failed."
            );
        }

        alert(
            data.message ||
            (
                action === "rejected"
                    ? "Withdrawal rejected successfully."
                    : "Withdrawal moved to processing successfully."
            )
        );

        await loadAdminDashboardData();

    } catch (error) {
        console.error(
            "Withdrawal review error:",
            error
        );

        alert(
            "Unable to update withdrawal: " +
            error.message
        );

    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = originalText;
        }
    }
}


/* =========================================================
   31. DEPOSIT TRANSACTION TRASH
========================================================= */

const refreshTrashButton =
    document.getElementById("refreshTrashButton");

const trashTransactionsTable =
    document.getElementById("trashTransactionsTable");

const trashCountBadge =
    document.getElementById("trashCountBadge");


async function moveDepositToTrash(
    depositId,
    button
) {
    if (!depositId) {
        alert("Transaction ID is missing.");
        return;
    }

    const confirmed = window.confirm(
        "Move this deposit transaction to Trash? You can restore it later. This action will not directly change the member's wallet balance."
    );

    if (!confirmed) return;

    const originalText =
        button?.textContent || "Delete";

    if (button) {
        button.disabled = true;
        button.textContent = "Moving...";
    }

    try {
        const { data, error } =
            await nexusAdminSupabase.rpc(
                "admin_trash_deposit",
                {
                    p_deposit_id: depositId
                }
            );

        if (error) throw error;

        if (!data || data.success !== true) {
            throw new Error(
                data?.message ||
                "Could not move this transaction to Trash."
            );
        }

        alert(
            data.message ||
            "Transaction moved to Trash successfully."
        );

        await loadAdminDashboardData();

    } catch (error) {
        console.error(
            "Move deposit to Trash error:",
            error
        );

        alert(
            error.message ||
            "Unable to move this transaction to Trash."
        );

    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = originalText;
        }
    }
}


/* Load trash using the confirmed SETOF return type */

async function loadAdminTrash() {
    if (!trashTransactionsTable) return;

    if (trashCountBadge) {
        trashCountBadge.hidden = true;
    }

    showAdminTableMessage(
        "trashTransactionsTable",
        7,
        "Loading deleted transactions..."
    );

    try {
        const { data, error } =
            await nexusAdminSupabase.rpc(
                "admin_list_deposit_trash"
            );

        if (error) throw error;

        const trashRecords =
            Array.isArray(data) ? data : [];

        if (trashCountBadge) {
            trashCountBadge.textContent =
                trashRecords.length;

            trashCountBadge.hidden =
                trashRecords.length === 0;
        }

        if (!trashRecords.length) {
            showAdminTableMessage(
                "trashTransactionsTable",
                7,
                "Your Trash is empty."
            );
            return;
        }

        trashTransactionsTable.replaceChildren();

        trashRecords.forEach(deposit => {
            const row = document.createElement("tr");

            row.appendChild(
                createAdminTableCell(
                    deposit.reference || deposit.id
                )
            );

            row.appendChild(
                createAdminTableCell(
                    getAdminMemberName(
                        deposit.user_id,
                        adminProfilesCache
                    )
                )
            );

            row.appendChild(
                createAdminTableCell(
                    formatNexusAdminMoney(deposit.amount)
                )
            );

            row.appendChild(
                createAdminTableCell(
                    getAdminPaymentMethodLabel(
                        deposit.payment_method
                    )
                )
            );

            row.appendChild(
                createAdminStatusCell(deposit.status)
            );

            row.appendChild(
                createAdminTableCell(
                    formatAdminDateTime(deposit.deleted_at)
                )
            );

            const actionCell =
                document.createElement("td");

            const restoreButton =
                document.createElement("button");

            restoreButton.type = "button";
            restoreButton.textContent = "Restore";
            restoreButton.className =
                "admin-action-button";

            restoreButton.addEventListener("click", () => {
                restoreDepositFromTrash(
                    deposit.id,
                    restoreButton
                );
            });

            actionCell.appendChild(restoreButton);
            row.appendChild(actionCell);

            trashTransactionsTable.appendChild(row);
        });

        console.log(
            "Nexus Trash loaded:",
            trashRecords.length
        );

    } catch (error) {
        console.error(
            "Trash loading error:",
            error
        );

        showAdminTableMessage(
            "trashTransactionsTable",
            7,
            "Unable to load Trash: " + error.message
        );
    }
}


async function restoreDepositFromTrash(
    depositId,
    button
) {
    if (!depositId) {
        alert("Transaction ID is missing.");
        return;
    }

    const confirmed = window.confirm(
        "Restore this deposit transaction? It will return to the Deposits page."
    );

    if (!confirmed) return;

    const originalText =
        button?.textContent || "Restore";

    if (button) {
        button.disabled = true;
        button.textContent = "Restoring...";
    }

    try {
        const { data, error } =
            await nexusAdminSupabase.rpc(
                "admin_restore_deposit",
                {
                    p_deposit_id: depositId
                }
            );

        if (error) throw error;

        if (!data || data.success !== true) {
            throw new Error(
                data?.message ||
                "Could not restore this transaction."
            );
        }

        alert(
            data.message ||
            "Transaction restored successfully."
        );

        await loadAdminDashboardData();

    } catch (error) {
        console.error(
            "Restore deposit error:",
            error
        );

        alert(
            error.message ||
            "Unable to restore this transaction."
        );

    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = originalText;
        }
    }
}


if (refreshTrashButton) {
    refreshTrashButton.addEventListener(
        "click",
        async function() {
            refreshTrashButton.disabled = true;

            const originalText =
                refreshTrashButton.textContent;

            refreshTrashButton.textContent =
                "Refreshing...";

            try {
                await loadAdminTrash();

            } finally {
                refreshTrashButton.disabled = false;
                refreshTrashButton.textContent =
                    originalText;
            }
        }
    );
}




/* =========================================================
   32. LOAD ALL DASHBOARD RECORDS
   REFRESH REQUESTS ARE QUEUED SAFELY
========================================================= */

async function loadAdminDashboardData() {

    /*
       If a load is already running, request another complete
       load after the current one finishes.
    */

    if (adminDashboardLoadPromise) {
        adminDashboardRefreshRequested = true;

        return adminDashboardLoadPromise;
    }

    adminDashboardLoadPromise = (async () => {

        let loadError = null;

        try {

            do {

                adminDashboardRefreshRequested = false;

                // Disable refresh button while loading
                if (refreshDepositsButton) {

                    refreshDepositsButton.disabled = true;

                    refreshDepositsButton.textContent =
                        "Refreshing...";
                }

                console.log(
                    "Loading Nexus admin dashboard data..."
                );


                /* =================================================
                   32.1 LOAD DASHBOARD DATABASE RECORDS
                ================================================= */

                const [
                    profilesResult,
                    walletsResult,
                    withdrawalsResult,
                    depositsResult,
                    pensionTransactionsResult
                ] = await Promise.all([

                    // Member profiles
                    nexusAdminSupabase
                        .from("profiles")
                        .select(
                            "id, full_name, phone, member_id, email, status, created_at"
                        )
                        .order("created_at", {
                            ascending: false
                        }),

                    // Member wallets
                    nexusAdminSupabase
                        .from("wallets")
                        .select(
                            "id, user_id, balance, total_deposits, total_withdrawals"
                        ),

                    // Withdrawal requests
                    nexusAdminSupabase
                        .from("withdrawal_requests")
                        .select(
                            "id, user_id, amount, withdrawal_method, payment_details, status, created_at, completed_at"
                        )
                        .order("created_at", {
                            ascending: false
                        }),

                    // Active savings deposit transactions
                    nexusAdminSupabase
                        .from("deposit_transactions")
                        .select(
                            "id, user_id, amount, payment_method, payment_phone, reference, status, created_at, paid_at, deleted_at"
                        )
                        .is("deleted_at", null)
                        .order("created_at", {
                            ascending: false
                        }),

                    // Pension ledger transactions
                    nexusAdminSupabase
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
                        .order("created_at", {
                            ascending: false
                        })

                ]);


                /* =================================================
                   32.2 CHECK REQUIRED DATABASE RESULTS
                ================================================= */

                if (profilesResult.error) {
                    throw profilesResult.error;
                }

                if (walletsResult.error) {
                    throw walletsResult.error;
                }

                if (withdrawalsResult.error) {
                    throw withdrawalsResult.error;
                }

                // Pension ledger is required for the admin
                // transaction section to display pension activity.
                if (pensionTransactionsResult.error) {
                    throw pensionTransactionsResult.error;
                }


                /* =================================================
                   32.3 PREPARE DASHBOARD DATA
                ================================================= */

                const profiles =
                    profilesResult.data || [];

                const wallets =
                    walletsResult.data || [];

                const withdrawals =
                    withdrawalsResult.data || [];

                // Deposits are optional so other dashboard
                // information can still load if this query fails.
                const depositsAvailable =
                    !depositsResult.error;

                const deposits =
                    depositsAvailable
                        ? (depositsResult.data || [])
                        : [];

                // Pension transactions from the pension ledger
                const pensionTransactions =
                    pensionTransactionsResult.data || [];


                /* =================================================
                   32.4 UPDATE DASHBOARD CACHES
                ================================================= */

                adminProfilesCache = profiles;

                adminWalletsCache = wallets;

                adminDepositsCache = deposits;

                adminWithdrawalsCache = withdrawals;

                adminPensionTransactionsCache =
                    pensionTransactions;

                adminDepositsAvailable =
                    depositsAvailable;


                if (depositsResult.error) {

                    console.error(
                        "Deposit transaction loading error:",
                        depositsResult.error
                    );

                }


                /* =================================================
                   32.5 UPDATE TOTAL MEMBERS
                ================================================= */

                const totalMembersElement =
                    document.getElementById("totalMembers");

                if (totalMembersElement) {

                    totalMembersElement.textContent =
                        profiles.length.toLocaleString("en-GH");

                }


                /* =================================================
                   32.6 CALCULATE TOTAL MEMBER WALLET BALANCES
                ================================================= */

                const totalBalances =
                    wallets.reduce((sum, wallet) => {

                        return sum +
                            getMemberDisplayBalance(wallet);

                    }, 0);


                const totalWalletBalancesElement =
                    document.getElementById(
                        "totalWalletBalances"
                    );

                if (totalWalletBalancesElement) {

                    totalWalletBalancesElement.textContent =
                        formatNexusAdminMoney(totalBalances);

                }


                /* =================================================
                   32.7 RENDER DASHBOARD MEMBERS
                ================================================= */

                displayAdminMembers(profiles);


                /* =================================================
                   32.8 RENDER DATE-FILTERED DASHBOARD
                ================================================= */

                renderAdminDateFilteredDashboard();


                /* =================================================
                   32.9 LOAD DEPOSIT TRASH
                ================================================= */

                if (typeof loadAdminTrash === "function") {

                    await loadAdminTrash();

                }


                /* =================================================
                   32.10 DASHBOARD LOADING SUMMARY
                ================================================= */

                console.log(
                    "Nexus admin dashboard data loaded.",
                    {
                        members: profiles.length,

                        wallets: wallets.length,

                        totalWalletBalances: totalBalances,

                        depositTransactions: deposits.length,

                        withdrawalRequests: withdrawals.length,

                        pensionTransactions:
                            pensionTransactions.length,

                        totalFinancialTransactions:
                            deposits.length +
                            withdrawals.length +
                            pensionTransactions.length,

                        depositsAvailable:
                            depositsAvailable,

                        selectedDateRange:
                            adminDateFilterState
                    }
                );


            } while (adminDashboardRefreshRequested);


        } catch (error) {

            loadError = error;

            console.error(
                "Dashboard data loading error:",
                error
            );


        } finally {

            // Release dashboard loading lock
            adminDashboardLoadPromise = null;


            // Restore refresh button
            if (refreshDepositsButton) {

                refreshDepositsButton.disabled = false;

                refreshDepositsButton.textContent =
                    "↻ Refresh Deposits";

            }

        }


        // Allow the calling function to handle the error
        if (loadError) {

            throw loadError;

        }

    })();


    return adminDashboardLoadPromise;

}


/* =========================================================
   END OF SECTION 32
========================================================= */




/* =========================================================
   33. REFRESH DASHBOARD BUTTON
========================================================= */

if (refreshDepositsButton) {
    refreshDepositsButton.addEventListener(
        "click",
        async function() {
            try {
                await loadAdminDashboardData();

            } catch (error) {
                console.error(
                    "Dashboard refresh error:",
                    error
                );

                alert(
                    "Could not refresh dashboard records: " +
                    error.message
                );
            }
        }
    );
}


/* =========================================================
   34. NEXUS TELLER MANAGEMENT SYSTEM
========================================================= */

const createTellerForm =
    document.getElementById("createTellerForm");

const createTellerButton =
    document.getElementById("createTellerButton");

const createTellerMessage =
    document.getElementById("createTellerMessage");

const tellerSearchInput =
    document.getElementById("tellerSearchInput");

const tellersTable =
    document.getElementById("tellersTable");

const refreshTellersButton =
    document.getElementById("refreshTellersButton");


/* Teller statistics */

function updateAdminTellerStatistics(tellers = []) {
    const total =
        document.getElementById("tellerTotalCount");

    const active =
        document.getElementById("activeTellerCount");

    const suspended =
        document.getElementById("suspendedTellerCount");

    const inactive =
        document.getElementById("inactiveTellerCount");

    const badge =
        document.getElementById("tellerCountBadge");

    const activeCount = tellers.filter(
        teller =>
            normalizeAdminStatus(teller.status) === "active"
    ).length;

    const suspendedCount = tellers.filter(
        teller =>
            normalizeAdminStatus(teller.status) === "suspended"
    ).length;

    const inactiveCount = tellers.filter(
        teller =>
            normalizeAdminStatus(teller.status) === "inactive"
    ).length;

    if (total) {
        total.textContent =
            tellers.length.toLocaleString("en-GH");
    }

    if (active) {
        active.textContent =
            activeCount.toLocaleString("en-GH");
    }

    if (suspended) {
        suspended.textContent =
            suspendedCount.toLocaleString("en-GH");
    }

    if (inactive) {
        inactive.textContent =
            inactiveCount.toLocaleString("en-GH");
    }

    if (badge) {
        badge.textContent = tellers.length;
        badge.hidden = tellers.length === 0;
    }
}


/* Display teller directory */

function displayAdminTellers(tellers = []) {
    if (!tellersTable) return;

    const searchTerm = String(
        tellerSearchInput?.value || ""
    ).trim().toLowerCase();

    const filteredTellers = tellers.filter(teller => {
        const searchableValues = [
            teller.teller_code,
            teller.full_name,
            teller.email,
            teller.phone,
            teller.status
        ];

        return searchableValues.some(value =>
            String(value || "")
                .toLowerCase()
                .includes(searchTerm)
        );
    });

    const results =
        document.getElementById("tellerSearchResults");

    if (results) {
        results.textContent = searchTerm
            ? `${filteredTellers.length} matching teller account(s) found.`
            : `${tellers.length} registered teller account(s).`;
    }

    updateAdminTellerStatistics(tellers);

    if (!filteredTellers.length) {
        showAdminTableMessage(
            "tellersTable",
            7,
            searchTerm
                ? "No teller accounts match your search."
                : "No teller accounts have been created yet."
        );
        return;
    }

    tellersTable.replaceChildren();

    filteredTellers.forEach(teller => {
        const row = document.createElement("tr");

        row.appendChild(
            createAdminTableCell(teller.teller_code)
        );

        row.appendChild(
            createAdminTableCell(teller.full_name)
        );

        row.appendChild(
            createAdminTableCell(teller.email)
        );

        row.appendChild(
            createAdminTableCell(teller.phone)
        );

        row.appendChild(
            createAdminTableCell(
                formatAdminDate(teller.created_at)
            )
        );

        const statusCell =
            document.createElement("td");

        const statusLabel =
            document.createElement("span");

        const status =
            normalizeAdminStatus(teller.status);

        statusLabel.className =
            "member-status " +
            (
                ["active", "suspended", "inactive"]
                    .includes(status)
                    ? status
                    : "unknown"
            );

        statusLabel.textContent =
            status.toUpperCase();

        statusCell.appendChild(statusLabel);
        row.appendChild(statusCell);

        const actionCell =
            document.createElement("td");

        const createActionButton = (
            label,
            action,
            className = "admin-action-button"
        ) => {
            const button =
                document.createElement("button");

            button.type = "button";
            button.textContent = label;
            button.className = className;

            button.addEventListener("click", () => {
                updateAdminTellerStatus(
                    teller.user_id,
                    action,
                    button
                );
            });

            return button;
        };

        if (status === "active") {
            actionCell.appendChild(
                createActionButton(
                    "Suspend",
                    "suspended"
                )
            );

            actionCell.appendChild(
                createActionButton(
                    "Deactivate",
                    "inactive",
                    "admin-action-button reject"
                )
            );

        } else if (status === "suspended") {
            actionCell.appendChild(
                createActionButton(
                    "Activate",
                    "active"
                )
            );

            actionCell.appendChild(
                createActionButton(
                    "Deactivate",
                    "inactive",
                    "admin-action-button reject"
                )
            );

        } else if (status === "inactive") {
            actionCell.appendChild(
                createActionButton(
                    "Activate",
                    "active"
                )
            );

        } else {
            actionCell.textContent = "No action";
        }

        row.appendChild(actionCell);
        tellersTable.appendChild(row);
    });
}


/* =========================================================
   35. LOAD TELLER ACCOUNTS
   REFRESH REQUESTS ARE QUEUED SAFELY
========================================================= */

async function loadAdminTellers() {
    if (!tellersTable) return;

    if (adminTellersLoadPromise) {
        adminTellersRefreshRequested = true;
        return adminTellersLoadPromise;
    }

    adminTellersLoadPromise = (async () => {
        let loadError = null;

        try {
            do {
                adminTellersRefreshRequested = false;

                showAdminTableMessage(
                    "tellersTable",
                    7,
                    "Loading teller accounts..."
                );

                const { data, error } =
                    await nexusAdminSupabase
                        .from("nexus_tellers")
                        .select(`
                            user_id,
                            teller_code,
                            full_name,
                            email,
                            phone,
                            status,
                            created_at,
                            updated_at
                        `)
                        .order(
                            "created_at",
                            { ascending: false }
                        );

                if (error) throw error;

                adminTellersCache = data || [];

                displayAdminTellers(adminTellersCache);

                console.log(
                    "Nexus teller accounts loaded:",
                    adminTellersCache.length
                );

            } while (adminTellersRefreshRequested);

        } catch (error) {
            loadError = error;

            console.error(
                "Teller loading error:",
                error
            );

            showAdminTableMessage(
                "tellersTable",
                7,
                "Unable to load teller accounts: " +
                error.message
            );

            if (createTellerMessage) {
                createTellerMessage.textContent =
                    "Teller records could not be loaded.";
            }

        } finally {
            adminTellersLoadPromise = null;
        }

        if (loadError) {
            throw loadError;
        }
    })();

    return adminTellersLoadPromise;
}


/* =========================================================
   36. CREATE NEW TELLER ACCOUNT
========================================================= */

if (createTellerForm) {
    createTellerForm.addEventListener(
        "submit",
        async function(event) {
            event.preventDefault();

            const fullName =
                document.getElementById("tellerFullName")
                    ?.value.trim();

            const email =
                document.getElementById("tellerEmail")
                    ?.value.trim().toLowerCase();

            const phone =
                document.getElementById("tellerPhone")
                    ?.value.trim();

            if (!fullName || !email || !phone) {
                if (createTellerMessage) {
                    createTellerMessage.textContent =
                        "Please complete all teller details.";
                }
                return;
            }

            if (fullName.length < 2) {
                if (createTellerMessage) {
                    createTellerMessage.textContent =
                        "Enter a valid teller full name.";
                }
                return;
            }

            const confirmed = window.confirm(
                "Create a teller account for " +
                fullName +
                "?\n\nAn email invitation will be sent to " +
                email +
                "."
            );

            if (!confirmed) return;

            const originalText =
                createTellerButton?.textContent ||
                "+ Create Teller";

            if (createTellerButton) {
                createTellerButton.disabled = true;
                createTellerButton.textContent =
                    "Creating Account...";
            }

            if (createTellerMessage) {
                createTellerMessage.textContent =
                    "Creating teller account and sending invitation...";
            }

            try {
                const { data, error } =
                    await nexusAdminSupabase.functions.invoke(
                        "create-nexus-teller",
                        {
                            body: {
                                full_name: fullName,
                                email,
                                phone
                            }
                        }
                    );

                if (error) {
                    let details = "";

                    try {
                        const response = error.context;

                        if (
                            response &&
                            typeof response.json === "function"
                        ) {
                            const result =
                                await response.json();

                            details =
                                result.message || "";
                        }
                    } catch (_) {
                        // Keep original error.
                    }

                    throw new Error(
                        details ||
                        error.message ||
                        "The teller creation service could not be reached."
                    );
                }

                if (!data || data.success !== true) {
                    throw new Error(
                        data?.message ||
                        "The teller account could not be created."
                    );
                }

                createTellerForm.reset();

                if (createTellerMessage) {
                    createTellerMessage.textContent =
                        "Teller account created successfully. " +
                        "Invitation sent to " +
                        email +
                        ". Teller Code: " +
                        (data.teller?.teller_code || "Created");
                }

                alert(
                    "Teller account created successfully.\n\n" +
                    "Name: " + fullName + "\n" +
                    "Email: " + email + "\n" +
                    "Teller Code: " +
                    (data.teller?.teller_code || "Created") +
                    "\n\nThe teller should check their email to set their password."
                );

                await loadAdminTellers();

            } catch (error) {
                console.error(
                    "Create teller error:",
                    error
                );

                if (createTellerMessage) {
                    createTellerMessage.textContent =
                        error.message ||
                        "Unable to create teller account.";
                }

                alert(
                    error.message ||
                    "Teller account creation failed."
                );

            } finally {
                if (createTellerButton) {
                    createTellerButton.disabled = false;
                    createTellerButton.textContent =
                        originalText;
                }
            }
        }
    );
}



/* =========================================================
   37. UPDATE TELLER ACCOUNT STATUS
   OPTIONAL REASON + DATABASE AUDIT LOG
   WITH DATABASE STATUS VERIFICATION
========================================================= */

async function updateAdminTellerStatus(
    userId,
    newStatus,
    button
) {

    if (
        !userId ||
        !["active", "suspended", "inactive"].includes(newStatus)
    ) {
        alert("Invalid teller account details.");
        return;
    }

    const teller = adminTellersCache.find(
        item => item.user_id === userId
    );

    if (!teller) {
        alert("Teller account could not be found.");
        return;
    }

    const actionLabels = {
        active: "activate",
        suspended: "suspend",
        inactive: "deactivate"
    };

    const action = actionLabels[newStatus];

    const confirmed = window.confirm(
        `Are you sure you want to ${action} the teller account belonging to ${
            teller.full_name || teller.email || "this teller"
        }?`
    );

    if (!confirmed) return;

    const reasonInput = window.prompt(
        `Enter an optional reason for ${action}ing this teller.\n\nLeave blank if no reason is required.`
    );

    if (reasonInput === null) return;

    const reason = reasonInput.trim();

    if (reason.length > 500) {
        alert("Reason cannot exceed 500 characters.");
        return;
    }

    const originalText = button?.textContent || "";

    if (button) {
        button.disabled = true;
        button.textContent = "Updating...";
    }

    try {

        console.log("Updating teller status:", {
            userId,
            requestedStatus: newStatus
        });

        const { data, error } =
            await nexusAdminSupabase.rpc(
                "admin_update_nexus_teller_status",
                {
                    p_user_id: userId,
                    p_new_status: newStatus,
                    p_reason: reason || null
                }
            );

        console.log("TELLER STATUS RPC RESPONSE:", {
            data,
            error
        });

        if (error) throw error;

        if (!data || data.success !== true) {
            throw new Error(
                data?.message ||
                "Teller account status could not be updated."
            );
        }

        // Verify the actual database status.
        const {
            data: verifiedTeller,
            error: verifyError
        } = await nexusAdminSupabase
            .from("nexus_tellers")
            .select(
                "user_id,teller_code,full_name,status,updated_at"
            )
            .eq("user_id", userId)
            .maybeSingle();

        if (verifyError) throw verifyError;

        if (!verifiedTeller) {
            throw new Error(
                "Teller record could not be verified after updating."
            );
        }

        console.log(
            "Verified teller database status:",
            verifiedTeller
        );

        if (
            String(verifiedTeller.status).toLowerCase() !==
            newStatus
        ) {
            throw new Error(
                `Status verification failed. Requested: ${newStatus}. Database returned: ${verifiedTeller.status}.`
            );
        }

        alert(
            `Teller account successfully ${action}d.\n\n` +
            `Teller: ${verifiedTeller.full_name}\n` +
            `Code: ${verifiedTeller.teller_code}\n` +
            `Database status: ${verifiedTeller.status}`
        );

        await loadAdminTellers();

    } catch (error) {

        console.error(
            "Teller status update or verification error:",
            error
        );

        alert(
            error.message ||
            "Unable to update teller account."
        );

    } finally {

        if (button) {
            button.disabled = false;
            button.textContent = originalText;
        }

    }
}







/* =========================================================
   38. TELLER SEARCH
========================================================= */

if (tellerSearchInput) {
    tellerSearchInput.addEventListener(
        "input",
        function() {
            displayAdminTellers(
                adminTellersCache
            );
        }
    );
}


/* =========================================================
   39. REFRESH TELLER DIRECTORY
========================================================= */

if (refreshTellersButton) {
    refreshTellersButton.addEventListener(
        "click",
        async function() {
            const originalText =
                refreshTellersButton.textContent;

            refreshTellersButton.disabled = true;
            refreshTellersButton.textContent =
                "Refreshing...";

            try {
                await loadAdminTellers();

            } catch (error) {
                console.error(
                    "Teller refresh error:",
                    error
                );

                alert(
                    "Could not refresh teller records: " +
                    error.message
                );

            } finally {
                refreshTellersButton.disabled = false;
                refreshTellersButton.textContent =
                    originalText;
            }
        }
    );
}


/* =========================================================
   40. ADMIN NOTIFICATION DATABASE INTEGRATION
========================================================= */

const adminNotificationsList =
    document.getElementById("adminNotificationsList");

const refreshAdminNotificationsButton =
    document.getElementById("refreshAdminNotifications");

let adminNotificationsCache = [];
let adminNotificationsLoadPromise = null;

/* =========================================================
   ADMIN REFUND MANAGEMENT
========================================================= */

const refundRequestsTable =
    document.getElementById("refundRequestsTable");

const refreshAdminRefundsButton =
    document.getElementById("refreshAdminRefunds");

let adminRefundRequestsCache = [];
let adminRefundRequestsLoadPromise = null;


function updateAdminNotificationBadge() {
    const unreadCount =
        adminNotificationsCache.filter(
            notification => !notification.is_read
        ).length;

    const badge =
        document.getElementById("adminNotificationBadge");

    if (badge) {
        badge.textContent = unreadCount;
        badge.hidden = unreadCount === 0;
    }
}


function displayAdminNotifications(notifications = []) {
    if (!adminNotificationsList) return;

    adminNotificationsList.replaceChildren();

    if (!notifications.length) {
        const empty = document.createElement("p");

        empty.className = "empty-table";
        empty.textContent = "No notifications found.";

        adminNotificationsList.appendChild(empty);

        updateAdminNotificationBadge();
        return;
    }

    notifications.forEach(notification => {
        const card = document.createElement("div");

        card.className =
            "admin-notification-item" +
            (notification.is_read ? " read" : " unread");

        const heading = document.createElement("h4");
        heading.textContent =
            notification.title || "Notification";

        const message = document.createElement("p");
        message.textContent =
            notification.message || "";

        const details = document.createElement("small");

        const profile = adminProfilesCache.find(
            item => item.id === notification.user_id
        );

        details.textContent =
            (profile?.full_name ||
                profile?.member_id ||
                "Member") +
            " · " +
            (notification.type || "account") +
            " · " +
            formatAdminDateTime(notification.created_at);

        card.appendChild(heading);
        card.appendChild(message);
        card.appendChild(details);

        if (!notification.is_read) {
            const markReadButton =
                document.createElement("button");

            markReadButton.type = "button";
            markReadButton.textContent = "Mark as read";
            markReadButton.className =
                "admin-action-button";

            markReadButton.addEventListener("click", () => {
                markAdminNotificationRead(
                    notification.id,
                    markReadButton
                );
            });

            card.appendChild(markReadButton);
        } else {
            const readLabel =
                document.createElement("small");

            readLabel.textContent = "Read";
            card.appendChild(readLabel);
        }

        adminNotificationsList.appendChild(card);
    });

    updateAdminNotificationBadge();
}


async function loadAdminNotifications() {
    if (!adminNotificationsList) return;

    if (adminNotificationsLoadPromise) {
        return adminNotificationsLoadPromise;
    }

    adminNotificationsLoadPromise = (async () => {
        adminNotificationsList.textContent =
            "Loading notifications...";

        try {
            const { data, error } =
                await nexusAdminSupabase.rpc(
                    "admin_list_nexus_notifications"
                );

            if (error) throw error;

            adminNotificationsCache =
                Array.isArray(data) ? data : [];

            displayAdminNotifications(
                adminNotificationsCache
            );

            console.log(
                "Administrator notifications loaded:",
                adminNotificationsCache.length
            );

        } catch (error) {
            console.error(
                "Administrator notification loading error:",
                error
            );

            adminNotificationsList.textContent =
                "Unable to load notifications: " +
                error.message;

            throw error;

        } finally {
            adminNotificationsLoadPromise = null;
        }
    })();

    return adminNotificationsLoadPromise;
}


async function markAdminNotificationRead(
    notificationId,
    button
) {
    if (!notificationId) return;

    const originalText =
        button?.textContent || "Mark as read";

    if (button) {
        button.disabled = true;
        button.textContent = "Updating...";
    }

    try {
        const { data, error } =
            await nexusAdminSupabase.rpc(
                "admin_mark_nexus_notification_read",
                {
                    p_notification_id: notificationId
                }
            );

        if (error) throw error;

        if (data !== true) {
            throw new Error(
                "Notification could not be marked as read."
            );
        }

        const notification =
            adminNotificationsCache.find(
                item => item.id === notificationId
            );

        if (notification) {
            notification.is_read = true;
        }

        displayAdminNotifications(
            adminNotificationsCache
        );

    } catch (error) {
        console.error(
            "Mark notification as read error:",
            error
        );

        alert(
            error.message ||
            "Unable to update notification."
        );

        if (button) {
            button.disabled = false;
            button.textContent = originalText;
        }
    }
}


async function markAllAdminNotificationsRead() {
    const unreadCount =
        adminNotificationsCache.filter(
            item => !item.is_read
        ).length;

    if (!unreadCount) {
        alert("There are no unread notifications.");
        return;
    }

    if (!window.confirm(
        "Mark all administrator notifications as read?"
    )) {
        return;
    }

    try {
        const { data, error } =
            await nexusAdminSupabase.rpc(
                "admin_mark_all_nexus_notifications_read"
            );

        if (error) throw error;

        adminNotificationsCache.forEach(item => {
            item.is_read = true;
        });

        displayAdminNotifications(
            adminNotificationsCache
        );

        alert(
            `${Number(data) || 0} notification(s) marked as read.`
        );

    } catch (error) {
        console.error(
            "Mark all notifications as read error:",
            error
        );

        alert(
            error.message ||
            "Unable to mark notifications as read."
        );
    }
}


if (refreshAdminNotificationsButton) {
    refreshAdminNotificationsButton.addEventListener(
        "click",
        async function() {
            const originalText =
                this.textContent;

            this.disabled = true;
            this.textContent = "Refreshing...";

            try {
                await loadAdminNotifications();

            } catch (_) {
                // Error is already displayed in the notifications area.
            } finally {
                this.disabled = false;
                this.textContent = originalText;
            }
        }
    );
}


const markAllAdminNotificationsButton =
    document.getElementById(
        "markAllAdminNotificationsRead"
    );

if (markAllAdminNotificationsButton) {
    markAllAdminNotificationsButton.addEventListener(
        "click",
        markAllAdminNotificationsRead
    );
}

/* =========================================================
   LOAD ADMIN REFUND REQUESTS
========================================================= */

async function loadAdminRefundRequests() {

    if (!refundRequestsTable) return;

    if (adminRefundRequestsLoadPromise) {
        return adminRefundRequestsLoadPromise;
    }

    adminRefundRequestsLoadPromise = (async () => {

        refundRequestsTable.innerHTML = `
            <tr>
                <td colspan="8" style="text-align:center;">
                    Loading refund requests...
                </td>
            </tr>
        `;

        try {

            const { data, error } =
                await nexusAdminSupabase.rpc(
                    "admin_list_nexus_refund_requests"
                );

            if (error) throw error;

            adminRefundRequestsCache =
                Array.isArray(data) ? data : [];

            displayAdminRefundRequests(
                adminRefundRequestsCache
            );

            console.log(
                "Administrator refund requests loaded:",
                adminRefundRequestsCache.length
            );

        } catch (error) {

            console.error(
                "Administrator refund loading error:",
                error
            );

            refundRequestsTable.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align:center;">
                        Unable to load refund requests.
                    </td>
                </tr>
            `;

            throw error;

        } finally {

            adminRefundRequestsLoadPromise = null;

        }

    })();

    return adminRefundRequestsLoadPromise;
}



/* =========================================================
   DISPLAY ADMIN REFUND REQUESTS
   CUSTOMER NAME + EMAIL + REFUND AUDIT
========================================================= */

function displayAdminRefundRequests(refunds) {

    if (!refundRequestsTable) return;

    const records = Array.isArray(refunds) ? refunds : [];

    // Safely format database values before inserting into HTML.
    const escapeHTML = value => String(value ?? "").replace(
        /[&<>"']/g,
        character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]
    );

    const formatMoney = amount => {
        const value = Number(amount);

        return Number.isFinite(value)
            ? "GH₵ " + value.toFixed(2)
            : "GH₵ 0.00";
    };

    const formatDate = date => {

        if (!date) return "—";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "—";
        }

        return parsedDate.toLocaleString("en-GH", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    // Customer information from the database RPC.
    const formatMember = refund => {

        const customerName =
            String(refund.customer_name || "").trim();

        const customerEmail =
            String(refund.customer_email || "").trim();

        if (customerName && customerEmail) {
            return `
                <strong>${escapeHTML(customerName)}</strong>
                <br>
                <small>${escapeHTML(customerEmail)}</small>
            `;
        }

        if (customerName) {
            return `<strong>${escapeHTML(customerName)}</strong>`;
        }

        if (customerEmail) {
            return escapeHTML(customerEmail);
        }

        return `
            <span title="${escapeHTML(refund.user_id || "")}">
                Customer information unavailable
            </span>
        `;
    };

    // Update refund statistics.
    const pendingCount = records.filter(refund =>
        ["initiating", "pending"].includes(
            String(refund.status).toLowerCase()
        )
    ).length;

    const processingCount = records.filter(refund =>
        String(refund.status).toLowerCase() === "processing"
    ).length;

    const attentionCount = records.filter(refund =>
        String(refund.status).toLowerCase() === "needs_attention"
    ).length;

    const processedCount = records.filter(refund =>
        String(refund.status).toLowerCase() === "processed"
    ).length;

    const updateStat = (id, value) => {

        const element = document.getElementById(id);

        if (element) {
            element.textContent = value;
        }
    };

    updateStat("adminPendingRefunds", pendingCount);
    updateStat("adminProcessingRefunds", processingCount);
    updateStat("adminRefundsNeedsAttention", attentionCount);
    updateStat("adminProcessedRefunds", processedCount);

    // Empty state.
    if (records.length === 0) {

        refundRequestsTable.innerHTML = `
            <tr>
                <td colspan="8" class="empty-table">
                    No refund requests found.
                </td>
            </tr>
        `;

        return;
    }

    // Render refund records.
    refundRequestsTable.innerHTML = records.map(refund => {

        const status = String(
            refund.status || "unknown"
        ).toLowerCase();

        const allowedStatuses = [
            "initiating",
            "pending",
            "processing",
            "needs_attention",
            "processed",
            "failed"
        ];

        const safeStatus = allowedStatuses.includes(status)
            ? status
            : "unknown";

        const displayStatus = safeStatus
            .replace(/_/g, " ")
            .replace(/\b\w/g, letter => letter.toUpperCase());

        const refundReference = escapeHTML(
            refund.paystack_refund_reference || "—"
        );

        const depositReference = escapeHTML(
            refund.paystack_transaction_reference || "—"
        );

        const member = formatMember(refund);

        const amount = escapeHTML(
            formatMoney(refund.amount)
        );

        const walletDebited = refund.wallet_debited === true
            ? "Yes"
            : "No";

        const walletRestored = refund.wallet_restored === true
            ? "Yes"
            : "No";

        const createdAt = escapeHTML(
            formatDate(refund.created_at)
        );

        return `
            <tr>
                <td>
                    <strong>${refundReference}</strong>
                </td>

                <td>
                    ${depositReference}
                </td>

                <td>
                    ${member}
                </td>

                <td>
                    <strong>${amount}</strong>
                </td>

                <td>
                    <span class="status-badge status-${safeStatus}">
                        ${displayStatus}
                    </span>
                </td>

                <td>${walletDebited}</td>

                <td>${walletRestored}</td>

                <td>${createdAt}</td>
            </tr>
        `;

    }).join("");
}


    
            

/* =========================================================
   REFRESH ADMIN REFUND REQUESTS
========================================================= */

if (refreshAdminRefundsButton) {

    refreshAdminRefundsButton.addEventListener(
        "click",
        async function() {

            const originalText = this.textContent;

            this.disabled = true;
            this.textContent = "Refreshing...";

            try {

                await loadAdminRefundRequests();

            } catch (_) {

                // Error is already displayed in the refund table.

            } finally {

                this.disabled = false;
                this.textContent = originalText;

            }
        }
    );
}

/* =========================================================
   41. NEXUS ADMIN REPORTS
   Uses the global admin date filter
========================================================= */


/* ---------------------------------------------------------
   1. GET THE DATE RANGE
--------------------------------------------------------- */

function getNexusReportDateRange() {
    const state = adminDateFilterState || {};

    return {
        from: state.from || "",
        to: state.to || ""
    };
}


/* ---------------------------------------------------------
   2. GET THE CORRECT FINANCIAL DATE FOR EACH RECORD

   Deposits:
   - Successful: paid_at, otherwise created_at
   - Other statuses: created_at

   Withdrawals:
   - Completed: completed_at, otherwise created_at
   - Other statuses: created_at
--------------------------------------------------------- */

function getNexusReportDateKey(item, type) {
    if (!item) return "";

    let dateValue = item.created_at || null;

    const status = normalizeAdminStatus(item.status);

    if (type === "deposit" && status === "successful") {
        dateValue = item.paid_at || item.created_at || null;
    }

    if (type === "withdrawal" && status === "completed") {
        dateValue = item.completed_at || item.created_at || null;
    }

    if (!dateValue) return "";

    return getAdminGhanaDateKey(dateValue);
}


/* ---------------------------------------------------------
   3. CHECK WHETHER A RECORD IS INSIDE THE DATE RANGE
--------------------------------------------------------- */

function isNexusReportDateIncluded(item, type) {
    const range = getNexusReportDateRange();

    const dateKey = getNexusReportDateKey(item, type);

    if (!dateKey) return false;

    if (range.from && dateKey < range.from) {
        return false;
    }

    if (range.to && dateKey > range.to) {
        return false;
    }

    return true;
}


/* ---------------------------------------------------------
   4. GET FILTERED REPORT RECORDS

   These functions use the loaded admin caches and apply
   the selected date range directly.
--------------------------------------------------------- */

function getNexusReportDeposits() {
    const records = Array.isArray(adminDepositsCache)
        ? adminDepositsCache
        : [];

    return records.filter(item =>
        isNexusReportDateIncluded(item, "deposit")
    );
}


function getNexusReportWithdrawals() {
    const records = Array.isArray(adminWithdrawalsCache)
        ? adminWithdrawalsCache
        : [];

    return records.filter(item =>
        isNexusReportDateIncluded(item, "withdrawal")
    );
}


function getNexusReportNewMembers() {
    const records = Array.isArray(adminProfilesCache)
        ? adminProfilesCache
        : [];

    return records.filter(profile =>
        isNexusReportDateIncluded(profile, "member")
    );
}


/* ---------------------------------------------------------
   5. RENDER REPORTS
--------------------------------------------------------- */

function renderNexusAdminReports() {
    const deposits = getNexusReportDeposits();
    const withdrawals = getNexusReportWithdrawals();
    const newMembers = getNexusReportNewMembers();

    const successfulDeposits = deposits.filter(item =>
        normalizeAdminStatus(item.status) === "successful"
    );

    const completedWithdrawals = withdrawals.filter(item =>
        normalizeAdminStatus(item.status) === "completed"
    );

    const totalDepositAmount = successfulDeposits.reduce(
        (sum, item) =>
            sum + getAdminNumber(item.amount),
        0
    );

    const totalWithdrawalAmount = completedWithdrawals.reduce(
        (sum, item) =>
            sum + getAdminNumber(item.amount),
        0
    );

    const transactionCount =
        deposits.length + withdrawals.length;

    const reportValues = {
        reportDepositTotal: adminDepositsAvailable
            ? formatNexusAdminMoney(totalDepositAmount)
            : "Unavailable",

        reportWithdrawalTotal:
            formatNexusAdminMoney(totalWithdrawalAmount),

        reportNewMembers:
            newMembers.length.toLocaleString("en-GH"),

        reportTransactionCount:
            transactionCount.toLocaleString("en-GH")
    };

    Object.entries(reportValues).forEach(
        ([elementId, value]) => {
            const element =
                document.getElementById(elementId);

            if (element) {
                element.textContent = value;
            }
        }
    );

    const range = getNexusReportDateRange();

    const message =
        document.getElementById("adminReportMessage");

    if (message) {
        message.textContent =
            `Report period: ${range.from || "Beginning"} to ${range.to || "Today"}. ` +
            `${deposits.length} deposits, ` +
            `${withdrawals.length} withdrawals and ` +
            `${newMembers.length} new members found.`;
    }
}


/* ---------------------------------------------------------
   6. CSV EXPORT
--------------------------------------------------------- */

function exportNexusAdminReport() {
    if (!adminDepositsAvailable) {
        alert(
            "Deposit records are unavailable. The report cannot be exported as a complete financial report."
        );
        return;
    }

    const deposits = getNexusReportDeposits();
    const withdrawals = getNexusReportWithdrawals();

    const rows = [
        [
            "Reference",
            "Member",
            "Type",
            "Amount (GHS)",
            "Payment Method",
            "Status",
            "Date"
        ]
    ];

    deposits.forEach(deposit => {
        rows.push([
            deposit.reference || deposit.id,

            getAdminMemberName(
                deposit.user_id,
                adminProfilesCache
            ),

            "Deposit",

            getAdminNumber(deposit.amount).toFixed(2),

            getAdminPaymentMethodLabel(
                deposit.payment_method
            ),

            deposit.status,

            formatAdminDateTime(
                deposit.paid_at || deposit.created_at
            )
        ]);
    });

    withdrawals.forEach(withdrawal => {
        rows.push([
            "WDR-" + String(withdrawal.id).slice(0, 8),

            getAdminMemberName(
                withdrawal.user_id,
                adminProfilesCache
            ),

            "Withdrawal",

            getAdminNumber(withdrawal.amount).toFixed(2),

            getAdminPaymentMethodLabel(
                withdrawal.withdrawal_method
            ),

            withdrawal.status,

            formatAdminDateTime(
                withdrawal.completed_at ||
                withdrawal.created_at
            )
        ]);
    });

    const escapeCSV = value => {
        let text = String(value ?? "");

        // Prevent spreadsheet formula injection.
        if (/^[=+\-@\t\r]/.test(text)) {
            text = "'" + text;
        }

        return '"' + text.replace(/"/g, '""') + '"';
    };

    const csv = rows
        .map(row => row.map(escapeCSV).join(","))
        .join("\r\n");

    const blob = new Blob(
        ["\uFEFF" + csv],
        {
            type: "text/csv;charset=utf-8;"
        }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    const range = getNexusReportDateRange();

    link.download =
        "Nexus_Wealth_Report_" +
        (range.from || "Beginning") +
        "_to_" +
        (range.to || "Today") +
        ".csv";

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);
}


/* ---------------------------------------------------------
   7. CONNECT THE EXPORT BUTTON
--------------------------------------------------------- */

const exportAdminReportButton =
    document.getElementById("exportAdminReport");

if (exportAdminReportButton) {
    // Prevent duplicate click handlers.
    exportAdminReportButton.onclick =
        exportNexusAdminReport;
}


/* ---------------------------------------------------------
   8. REFRESH REPORTS WHEN THE DATE FILTER IS APPLIED
      OR RESET
--------------------------------------------------------- */

const applyReportDateFilterButton =
    document.getElementById("applyAdminDateFilter");

const resetReportDateFilterButton =
    document.getElementById("resetAdminDateFilter");

if (
    applyReportDateFilterButton &&
    !applyReportDateFilterButton.dataset.reportRefreshBound
) {
    applyReportDateFilterButton.dataset.reportRefreshBound = "true";

    applyReportDateFilterButton.addEventListener("click", () => {
        // Allow the existing date-filter handler to update
        // adminDateFilterState before rendering.
        setTimeout(() => {
            renderNexusAdminReports();
        }, 0);
    });
}

if (
    resetReportDateFilterButton &&
    !resetReportDateFilterButton.dataset.reportRefreshBound
) {
    resetReportDateFilterButton.dataset.reportRefreshBound = "true";

    resetReportDateFilterButton.addEventListener("click", () => {
        setTimeout(() => {
            renderNexusAdminReports();
        }, 0);
    });
}



/* =========================================================
   NEXUS WEALTH PARTNERS
   42. PLATFORM SETTINGS
   General Settings + Deposit Controls
========================================================= */

const NEXUS_SETTINGS_DEFAULTS = {
    platform_name: "NEXUS WEALTH PARTNERS",
    support_email: "",
    support_phone: ""
};

let nexusSettingsLoaded = false;


/* =========================================================
   42.1 GENERAL SETTINGS MESSAGE
========================================================= */

function showNexusSettingsMessage(message, type = "info") {

    const element = document.getElementById(
        "adminSettingsMessage"
    );

    if (!element) return;

    element.textContent = message;
    element.dataset.type = type;
}


/* =========================================================
   42.2 DEPOSIT SETTINGS MESSAGE
========================================================= */

function showNexusDepositSettingsMessage(
    message,
    type = "info"
) {

    const element = document.getElementById(
        "nexusDepositSettingsMessage"
    );

    if (!element) return;

    element.textContent = message;
    element.dataset.type = type;
}


/* =========================================================
   42.3 ADMINISTRATOR VERIFICATION
========================================================= */

async function getNexusSettingsAdmin() {

    const {
        data: authData,
        error: authError
    } = await nexusAdminSupabase.auth.getUser();

    if (authError) throw authError;

    const user = authData?.user;

    if (!user) {

        throw new Error(
            "Administrator session has expired. Please log in again."
        );
    }

    const {
        data: isAdmin,
        error: adminError
    } = await nexusAdminSupabase.rpc(
        "is_nexus_admin"
    );

    if (adminError) throw adminError;

    if (isAdmin !== true) {

        throw new Error(
            "Access denied. Only authorized Nexus administrators can change platform settings."
        );
    }

    return user;
}


/* =========================================================
   42.4 LOAD ALL PLATFORM SETTINGS
========================================================= */

async function loadNexusPlatformSettings() {

    const generalForm = document.getElementById(
        "nexusGeneralSettingsForm"
    );

    const depositForm = document.getElementById(
        "nexusDepositSettingsForm"
    );

    if (!generalForm && !depositForm) return;

    showNexusSettingsMessage(
        "Loading platform settings..."
    );

    showNexusDepositSettingsMessage(
        "Loading deposit controls..."
    );

    try {

        const {
            data,
            error
        } = await nexusAdminSupabase
            .from("nexus_platform_settings")
            .select("setting_key, setting_value");

        if (error) throw error;

        const settingsMap = new Map();

        (data || []).forEach(row => {

            settingsMap.set(
                row.setting_key,
                row.setting_value
            );

        });


        /* -----------------------------------------
           GENERAL SETTINGS
        ----------------------------------------- */

        if (generalForm) {

            const settings = {
                ...NEXUS_SETTINGS_DEFAULTS
            };

            [
                "platform_name",
                "support_email",
                "support_phone"
            ].forEach(key => {

                if (settingsMap.has(key)) {

                    settings[key] = settingsMap.get(key);
                }

            });

            const platformName = document.getElementById(
                "nexusPlatformName"
            );

            const supportEmail = document.getElementById(
                "nexusSupportEmail"
            );

            const supportPhone = document.getElementById(
                "nexusSupportPhone"
            );

            if (platformName) {
                platformName.value =
                    settings.platform_name || "";
            }

            if (supportEmail) {
                supportEmail.value =
                    settings.support_email || "";
            }

            if (supportPhone) {
                supportPhone.value =
                    settings.support_phone || "";
            }

            showNexusSettingsMessage(
                "General platform settings loaded successfully.",
                "success"
            );
        }


        /* -----------------------------------------
           DEPOSIT SETTINGS
        ----------------------------------------- */

        if (depositForm) {

            const enabled = settingsMap.get(
                "deposits_enabled"
            );

            const minimum = settingsMap.get(
                "minimum_deposit"
            );

            const maximum = settingsMap.get(
                "maximum_deposit"
            );

            const validDepositSettings =
                typeof enabled === "boolean" &&
                typeof minimum === "number" &&
                typeof maximum === "number" &&
                Number.isFinite(minimum) &&
                Number.isFinite(maximum) &&
                minimum > 0 &&
                maximum >= minimum &&
                Number.isInteger(minimum * 100) &&
                Number.isInteger(maximum * 100);

            if (!validDepositSettings) {

                showNexusDepositSettingsMessage(
                    "Deposit settings are missing or invalid. Review the values and save valid settings.",
                    "error"
                );

                const status = document.getElementById(
                    "nexusDepositStatus"
                );

                if (status) {
                    status.textContent = "Unavailable";
                }

            } else {

                const enabledInput = document.getElementById(
                    "nexusDepositsEnabled"
                );

                const minimumInput = document.getElementById(
                    "nexusMinimumDeposit"
                );

                const maximumInput = document.getElementById(
                    "nexusMaximumDeposit"
                );

                if (enabledInput) {
                    enabledInput.checked = enabled;
                }

                if (minimumInput) {
                    minimumInput.value = minimum;
                }

                if (maximumInput) {
                    maximumInput.value = maximum;
                }

                const status = document.getElementById(
                    "nexusDepositStatus"
                );

                const currentMinimum = document.getElementById(
                    "nexusCurrentMinimumDeposit"
                );

                const currentMaximum = document.getElementById(
                    "nexusCurrentMaximumDeposit"
                );

                if (status) {
                    status.textContent = enabled
                        ? "Enabled"
                        : "Disabled";
                }

                if (currentMinimum) {

                    currentMinimum.textContent =
                        "GH₵" + minimum.toLocaleString(
                            "en-GH",
                            {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2
                            }
                        );
                }

                if (currentMaximum) {

                    currentMaximum.textContent =
                        "GH₵" + maximum.toLocaleString(
                            "en-GH",
                            {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2
                            }
                        );
                }

                showNexusDepositSettingsMessage(
                    "Saved deposit controls loaded successfully.",
                    "success"
                );
            }
        }

        nexusSettingsLoaded = true;

    } catch (error) {

        console.error(
            "Nexus platform settings loading error:",
            error
        );

        showNexusSettingsMessage(
            "Could not load platform settings: " +
            error.message,
            "error"
        );

        showNexusDepositSettingsMessage(
            "Could not load deposit controls: " +
            error.message,
            "error"
        );
    }
}


/* =========================================================
   42.5 SAVE ONE GENERAL SETTING
========================================================= */

async function saveNexusPlatformSetting(
    settingKey,
    settingValue,
    description
) {

    const user = await getNexusSettingsAdmin();

    const {
        error
    } = await nexusAdminSupabase
        .from("nexus_platform_settings")
        .upsert(
            {
                setting_key: settingKey,
                setting_value: settingValue,
                description: description,
                updated_by: user.id,
                updated_at: new Date().toISOString()
            },
            {
                onConflict: "setting_key"
            }
        );

    if (error) throw error;
}


/* =========================================================
   42.6 SAVE GENERAL SETTINGS
========================================================= */

async function saveNexusGeneralSettings(event) {

    event.preventDefault();

    const button = document.getElementById(
        "saveNexusGeneralSettings"
    );

    if (!button) return;

    const originalText = button.textContent;

    const platformName = document.getElementById(
        "nexusPlatformName"
    )?.value.trim();

    const supportEmail = document.getElementById(
        "nexusSupportEmail"
    )?.value.trim();

    const supportPhone = document.getElementById(
        "nexusSupportPhone"
    )?.value.trim();

    if (!platformName) {

        showNexusSettingsMessage(
            "Please enter the platform name.",
            "error"
        );

        return;
    }

    if (
        supportEmail &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)
    ) {

        showNexusSettingsMessage(
            "Please enter a valid support email address.",
            "error"
        );

        return;
    }

    button.disabled = true;
    button.textContent = "Saving...";

    showNexusSettingsMessage(
        "Saving general platform settings..."
    );

    try {

        await getNexusSettingsAdmin();

        await saveNexusPlatformSetting(
            "platform_name",
            platformName,
            "Name of the Nexus Wealth Partners platform."
        );

        await saveNexusPlatformSetting(
            "support_email",
            supportEmail,
            "Official platform support email."
        );

        await saveNexusPlatformSetting(
            "support_phone",
            supportPhone,
            "Official platform support telephone number."
        );

        showNexusSettingsMessage(
            "General platform settings saved successfully.",
            "success"
        );

    } catch (error) {

        console.error(
            "Saving Nexus general settings failed:",
            error
        );

        showNexusSettingsMessage(
            "Settings could not be saved: " +
            error.message,
            "error"
        );

    } finally {

        button.disabled = false;
        button.textContent = originalText;
    }
}


/* =========================================================
   42.7 SAVE DEPOSIT CONTROLS
========================================================= */

async function saveNexusDepositSettings(event) {

    event.preventDefault();

    const button = document.getElementById(
        "saveNexusDepositSettings"
    );

    if (!button) return;

    const originalText = button.textContent;

    const enabledInput = document.getElementById(
        "nexusDepositsEnabled"
    );

    const minimumInput = document.getElementById(
        "nexusMinimumDeposit"
    );

    const maximumInput = document.getElementById(
        "nexusMaximumDeposit"
    );

    if (!enabledInput || !minimumInput || !maximumInput) {

        showNexusDepositSettingsMessage(
            "Deposit settings form is incomplete.",
            "error"
        );

        return;
    }

    const depositsEnabled = enabledInput.checked;

    const minimumDeposit = Number(
        minimumInput.value
    );

    const maximumDeposit = Number(
        maximumInput.value
    );

    const validMinimum =
        Number.isFinite(minimumDeposit) &&
        minimumDeposit > 0 &&
        Math.round(minimumDeposit * 100) ===
            minimumDeposit * 100;

    const validMaximum =
        Number.isFinite(maximumDeposit) &&
        maximumDeposit > 0 &&
        Math.round(maximumDeposit * 100) ===
            maximumDeposit * 100;

    if (!validMinimum || !validMaximum) {

        showNexusDepositSettingsMessage(
            "Enter valid deposit amounts with no more than two decimal places.",
            "error"
        );

        return;
    }

    if (maximumDeposit < minimumDeposit) {

        showNexusDepositSettingsMessage(
            "Maximum deposit cannot be lower than minimum deposit.",
            "error"
        );

        return;
    }

    button.disabled = true;
    button.textContent = "Saving...";

    showNexusDepositSettingsMessage(
        "Saving deposit controls..."
    );

    try {

        const user = await getNexusSettingsAdmin();

        const timestamp = new Date().toISOString();

        const settingsToSave = [

            {
                setting_key: "deposits_enabled",
                setting_value: depositsEnabled,
                description:
                    "Controls whether members can initiate new deposits.",
                updated_by: user.id,
                updated_at: timestamp
            },

            {
                setting_key: "minimum_deposit",
                setting_value: minimumDeposit,
                description:
                    "Minimum permitted deposit amount in Ghana cedis.",
                updated_by: user.id,
                updated_at: timestamp
            },

            {
                setting_key: "maximum_deposit",
                setting_value: maximumDeposit,
                description:
                    "Maximum permitted deposit amount in Ghana cedis.",
                updated_by: user.id,
                updated_at: timestamp
            }

        ];

        const {
            error
        } = await nexusAdminSupabase
            .from("nexus_platform_settings")
            .upsert(
                settingsToSave,
                {
                    onConflict: "setting_key"
                }
            );

        if (error) throw error;


        /* Update current status only after database success */

        const status = document.getElementById(
            "nexusDepositStatus"
        );

        const currentMinimum = document.getElementById(
            "nexusCurrentMinimumDeposit"
        );

        const currentMaximum = document.getElementById(
            "nexusCurrentMaximumDeposit"
        );

        if (status) {

            status.textContent = depositsEnabled
                ? "Enabled"
                : "Disabled";
        }

        if (currentMinimum) {

            currentMinimum.textContent =
                "GH₵" + minimumDeposit.toLocaleString(
                    "en-GH",
                    {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }
                );
        }

        if (currentMaximum) {

            currentMaximum.textContent =
                "GH₵" + maximumDeposit.toLocaleString(
                    "en-GH",
                    {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                    }
                );
        }

        showNexusDepositSettingsMessage(
            "Deposit controls saved successfully. New deposit requests will use these settings.",
            "success"
        );

    } catch (error) {

        console.error(
            "Saving Nexus deposit settings failed:",
            error
        );

        showNexusDepositSettingsMessage(
            "Deposit controls could not be saved: " +
            error.message,
            "error"
        );

    } finally {

        button.disabled = false;
        button.textContent = originalText;
    }
}


/* =========================================================
   42.8 RELOAD DEPOSIT SETTINGS
========================================================= */

async function reloadNexusDepositSettings() {

    const button = document.getElementById(
        "reloadNexusDepositSettings"
    );

    if (button) {
        button.disabled = true;
    }

    try {

        await loadNexusPlatformSettings();

    } finally {

        if (button) {
            button.disabled = false;
        }
    }
}


/* =========================================================
   42.9 INITIALIZE PLATFORM SETTINGS
========================================================= */

function initializeNexusPlatformSettings() {

    const generalForm = document.getElementById(
        "nexusGeneralSettingsForm"
    );

    const depositForm = document.getElementById(
        "nexusDepositSettingsForm"
    );

    const reloadButton = document.getElementById(
        "reloadNexusDepositSettings"
    );


    /* General settings form */

    if (
        generalForm &&
        generalForm.dataset.initialized !== "true"
    ) {

        generalForm.dataset.initialized = "true";

        generalForm.addEventListener(
            "submit",
            saveNexusGeneralSettings
        );
    }


    /* Deposit settings form */

    if (
        depositForm &&
        depositForm.dataset.initialized !== "true"
    ) {

        depositForm.dataset.initialized = "true";

        depositForm.addEventListener(
            "submit",
            saveNexusDepositSettings
        );
    }


    /* Reload deposit settings button */

    if (
        reloadButton &&
        reloadButton.dataset.initialized !== "true"
    ) {

        reloadButton.dataset.initialized = "true";

        reloadButton.addEventListener(
            "click",
            reloadNexusDepositSettings
        );
    }
}

initializeNexusPlatformSettings();


/* =========================================================
   43. SETTINGS PAGE NAVIGATION INTEGRATION
========================================================= */

document.querySelectorAll(
    '.admin-nav-link[data-page="settings"]'
).forEach(link => {

    if (
        link.dataset.settingsLoaderAttached === "true"
    ) {
        return;
    }

    link.dataset.settingsLoaderAttached = "true";

    link.addEventListener("click", () => {

        loadNexusPlatformSettings().catch(error => {

            console.error(
                "Settings page loading failed:",
                error
            );

        });

    });

});

/* =========================================================
   41. ADMIN CUSTOMER SUPPORT
   Shared customer/teller/administrator support inbox
========================================================= */

const adminSupportTicketList =
    document.getElementById("adminSupportTicketList");

const adminSupportTicketSearch =
    document.getElementById("adminSupportTicketSearch");

const refreshAdminSupportButton =
    document.getElementById("refreshAdminSupportButton");

const adminSupportMessage =
    document.getElementById("adminSupportMessage");

const adminSupportConversation =
    document.getElementById("adminSupportConversation");

const adminSupportSubject =
    document.getElementById("adminSupportSubject");

const adminSupportCustomer =
    document.getElementById("adminSupportCustomer");

const adminSupportMemberId =
    document.getElementById("adminSupportMemberId");

const adminSupportCategory =
    document.getElementById("adminSupportCategory");

const adminSupportStatus =
    document.getElementById("adminSupportStatus");

const adminSupportDate =
    document.getElementById("adminSupportDate");

const adminSupportStatusSelect =
    document.getElementById("adminSupportStatusSelect");

const updateAdminSupportStatusButton =
    document.getElementById("updateAdminSupportStatusButton");

const adminSupportStatusMessage =
    document.getElementById("adminSupportStatusMessage");

const adminSupportMessageList =
    document.getElementById("adminSupportMessageList");

const adminSupportClosedNotice =
    document.getElementById("adminSupportClosedNotice");

const adminSupportReplyForm =
    document.getElementById("adminSupportReplyForm");

const adminSupportReply =
    document.getElementById("adminSupportReply");

const adminSupportReplyButton =
    document.getElementById("adminSupportReplyButton");

const closeAdminSupportConversation =
    document.getElementById("closeAdminSupportConversation");

let adminSupportTicketsCache = [];
let selectedAdminSupportTicketId = null;
let adminSupportTicketsLoadPromise = null;


function setAdminSupportMessage(message, type = "info") {
    if (!adminSupportMessage) return;

    adminSupportMessage.textContent = message || "";
    adminSupportMessage.dataset.type = type;
}


function setAdminSupportStatusMessage(message, type = "info") {
    if (!adminSupportStatusMessage) return;

    adminSupportStatusMessage.textContent = message || "";
    adminSupportStatusMessage.dataset.type = type;
}


function getAdminSupportStatusLabel(status) {
    const labels = {
        open: "Open",
        in_progress: "In Progress",
        resolved: "Resolved",
        closed: "Closed"
    };

    const key = normalizeAdminStatus(status);
    return labels[key] || key.replace(/_/g, " ");
}


function createAdminSupportTextElement(tagName, className, text) {
    const element = document.createElement(tagName);

    if (className) {
        element.className = className;
    }

    element.textContent =
        text === null || text === undefined || text === ""
            ? "—"
            : String(text);

    return element;
}


function renderAdminSupportTicketList() {
    if (!adminSupportTicketList) return;

    const searchTerm = String(
        adminSupportTicketSearch?.value || ""
    ).trim().toLowerCase();

    const filteredTickets = adminSupportTicketsCache.filter(ticket => {
        const searchableText = [
            ticket.customer_name,
            ticket.member_id,
            ticket.subject,
            ticket.category,
            ticket.status
        ].join(" ").toLowerCase();

        return searchableText.includes(searchTerm);
    });

    adminSupportTicketList.replaceChildren();

    if (!filteredTickets.length) {
        adminSupportTicketList.appendChild(
            createAdminSupportTextElement(
                "p",
                "empty-table",
                searchTerm
                    ? "No customer reports match your search."
                    : "There are no customer reports yet."
            )
        );
        return;
    }

    filteredTickets.forEach(ticket => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "admin-support-ticket-card";
        card.dataset.ticketId = ticket.ticket_id;
        card.setAttribute(
            "aria-pressed",
            String(ticket.ticket_id === selectedAdminSupportTicketId)
        );

        if (ticket.ticket_id === selectedAdminSupportTicketId) {
            card.classList.add("active");
        }

        const heading = document.createElement("div");
        heading.className = "admin-support-ticket-heading";

        heading.appendChild(
            createAdminSupportTextElement(
                "strong",
                "admin-support-ticket-subject",
                ticket.subject
            )
        );

        heading.appendChild(
            createAdminSupportTextElement(
                "span",
                "admin-support-status status-" +
                    normalizeAdminStatus(ticket.status).replace(
                        /[^a-z0-9_-]/g,
                        ""
                    ),
                getAdminSupportStatusLabel(ticket.status)
            )
        );

        const customerLine = createAdminSupportTextElement(
            "span",
            "admin-support-ticket-customer",
            `${ticket.customer_name || "Unknown customer"}${
                ticket.member_id ? " • " + ticket.member_id : ""
            }`
        );

        const detailLine = createAdminSupportTextElement(
            "span",
            "admin-support-ticket-meta",
            `${ticket.category || "General"} • Updated ${formatAdminDateTime(
                ticket.last_message_at || ticket.updated_at || ticket.created_at
            )}`
        );

        card.appendChild(heading);
        card.appendChild(customerLine);
        card.appendChild(detailLine);

        card.addEventListener("click", () => {
            openAdminSupportConversation(ticket.ticket_id);
        });

        adminSupportTicketList.appendChild(card);
    });
}

/* =========================================================
   LOAD ADMIN SUPPORT TICKETS
========================================================= */

async function loadAdminSupportTickets() {
    if (adminSupportTicketsLoadPromise) {
        return adminSupportTicketsLoadPromise;
    }

    adminSupportTicketsLoadPromise = (async () => {
        setAdminSupportMessage("Loading customer reports...");

        if (refreshAdminSupportButton) {
            refreshAdminSupportButton.disabled = true;
        }

        try {
            const { data, error } = await nexusAdminSupabase.rpc(
                "nexus_list_support_tickets",
                { p_limit: 100 }
            );

            if (error) throw error;

            adminSupportTicketsCache = Array.isArray(data) ? data : [];

            renderAdminSupportTicketList();

            if (selectedAdminSupportTicketId) {
                const stillExists = adminSupportTicketsCache.some(
                    ticket =>
                        ticket.ticket_id === selectedAdminSupportTicketId
                );

                if (stillExists) {
                    const selectedTicket = adminSupportTicketsCache.find(
                        ticket =>
                            ticket.ticket_id === selectedAdminSupportTicketId
                    );

                    if (selectedTicket) {
                        updateAdminSupportConversationHeader(selectedTicket);
                    }

                    await loadAdminSupportConversationMessages(
                        selectedAdminSupportTicketId
                    );
                } else {
                    resetAdminSupportConversation();
                }
            }

            setAdminSupportMessage(
                `${adminSupportTicketsCache.length} customer report(s) loaded.`,
                "success"
            );

        } catch (error) {
            console.error("Admin support ticket loading error:", error);

            setAdminSupportMessage(
                error.message ||
                "Could not load customer reports. Please refresh and try again.",
                "error"
            );

            throw error;

        } finally {
            if (refreshAdminSupportButton) {
                refreshAdminSupportButton.disabled = false;
            }

            adminSupportTicketsLoadPromise = null;
        }
    })();

    return adminSupportTicketsLoadPromise;
}


/* =========================================================
   RESET SUPPORT CONVERSATION
========================================================= */

function resetAdminSupportConversation() {
    selectedAdminSupportTicketId = null;

    if (adminSupportConversation) {
        adminSupportConversation.hidden = true;
    }

    if (adminSupportMessageList) {
        adminSupportMessageList.replaceChildren();
    }

    if (adminSupportReplyForm) {
        adminSupportReplyForm.reset();
    }

    setAdminSupportStatusMessage("");

    renderAdminSupportTicketList();
}


/* =========================================================
   UPDATE CONVERSATION HEADER
========================================================= */

function updateAdminSupportConversationHeader(ticket) {
    if (adminSupportSubject) {
        adminSupportSubject.textContent = ticket.subject || "Customer report";
    }

    if (adminSupportCustomer) {
        adminSupportCustomer.textContent =
            ticket.customer_name || "Unknown customer";
    }

    if (adminSupportMemberId) {
        adminSupportMemberId.textContent =
            ticket.member_id || "—";
    }

    if (adminSupportCategory) {
        adminSupportCategory.textContent =
            ticket.category || "General";
    }

    if (adminSupportStatus) {
        adminSupportStatus.textContent =
            getAdminSupportStatusLabel(ticket.status);
    }

    if (adminSupportDate) {
        adminSupportDate.textContent =
            formatAdminDateTime(ticket.created_at);
    }

    if (adminSupportStatusSelect) {
        adminSupportStatusSelect.value =
            normalizeAdminStatus(ticket.status);
    }

    const isClosed =
        normalizeAdminStatus(ticket.status) === "closed";

    if (adminSupportClosedNotice) {
        adminSupportClosedNotice.hidden = !isClosed;
    }

    if (adminSupportReply) {
        adminSupportReply.disabled = isClosed;
    }

    if (adminSupportReplyButton) {
        adminSupportReplyButton.disabled = isClosed;
    }

    if (adminSupportReplyForm) {
        adminSupportReplyForm.hidden = isClosed;
    }

    if (updateAdminSupportStatusButton) {
        updateAdminSupportStatusButton.disabled = false;
    }

    setAdminSupportStatusMessage("");
}

/* =========================================================
   RENDER CUSTOMER SUPPORT MESSAGES
========================================================= */

function renderAdminSupportMessages(messages = []) {
    if (!adminSupportMessageList) return;

    adminSupportMessageList.replaceChildren();

    if (!messages.length) {
        adminSupportMessageList.appendChild(
            createAdminSupportTextElement(
                "p",
                "empty-table",
                "No messages are available for this report."
            )
        );
        return;
    }

    messages.forEach(message => {
        const wrapper = document.createElement("article");

        const role = String(message.sender_role || "").toLowerCase();

        wrapper.className =
            "admin-support-message support-message-" +
            (["customer", "teller", "admin"].includes(role)
                ? role
                : "unknown");

        const header = document.createElement("div");
        header.className = "admin-support-message-header";

        header.appendChild(
            createAdminSupportTextElement(
                "strong",
                "admin-support-sender",
                message.sender_name ||
                    (role === "admin"
                        ? "Administrator"
                        : role === "teller"
                            ? "Teller"
                            : "Customer")
            )
        );

        header.appendChild(
            createAdminSupportTextElement(
                "span",
                "admin-support-sender-role",
                role.toUpperCase()
            )
        );

        header.appendChild(
            createAdminSupportTextElement(
                "time",
                "admin-support-message-time",
                formatAdminDateTime(message.created_at)
            )
        );

        const body = createAdminSupportTextElement(
            "p",
            "admin-support-message-body",
            message.message
        );

        body.style.whiteSpace = "pre-wrap";

        wrapper.appendChild(header);
        wrapper.appendChild(body);

        adminSupportMessageList.appendChild(wrapper);
    });

    adminSupportMessageList.scrollTop =
        adminSupportMessageList.scrollHeight;
}


/* =========================================================
   LOAD SELECTED CONVERSATION MESSAGES
========================================================= */

async function loadAdminSupportConversationMessages(ticketId) {
    if (!ticketId) return;

    const { data, error } = await nexusAdminSupabase.rpc(
        "nexus_list_support_messages",
        {
            p_ticket_id: ticketId
        }
    );

    if (error) throw error;

    renderAdminSupportMessages(
        Array.isArray(data) ? data : []
    );
}


/* =========================================================
   OPEN CUSTOMER SUPPORT CONVERSATION
========================================================= */

async function openAdminSupportConversation(ticketId) {
    const ticket = adminSupportTicketsCache.find(
        item => item.ticket_id === ticketId
    );

    if (!ticket) {
        setAdminSupportMessage(
            "The selected customer report could not be found.",
            "error"
        );
        return;
    }

    selectedAdminSupportTicketId = ticketId;

    if (adminSupportConversation) {
        adminSupportConversation.hidden = false;
    }

    updateAdminSupportConversationHeader(ticket);
    renderAdminSupportTicketList();

    if (adminSupportMessageList) {
        adminSupportMessageList.replaceChildren(
            createAdminSupportTextElement(
                "p",
                "empty-table",
                "Loading conversation..."
            )
        );
    }

    try {
        await loadAdminSupportConversationMessages(ticketId);

    } catch (error) {
        console.error(
            "Admin support conversation loading error:",
            error
        );

        if (adminSupportMessageList) {
            adminSupportMessageList.replaceChildren(
                createAdminSupportTextElement(
                    "p",
                    "empty-table",
                    error.message ||
                        "Could not load this conversation."
                )
            );
        }
    }
}


/* =========================================================
   SEND ADMIN SUPPORT REPLY
========================================================= */

async function submitAdminSupportReply(event) {
    event.preventDefault();

    const ticketId = selectedAdminSupportTicketId;

    const message = String(
        adminSupportReply?.value || ""
    ).trim();

    if (!ticketId) {
        setAdminSupportStatusMessage(
            "Select a customer report before replying.",
            "error"
        );
        return;
    }

    if (!message) {
        setAdminSupportStatusMessage(
            "Enter a reply before sending.",
            "error"
        );
        return;
    }

    if (message.length > 5000) {
        setAdminSupportStatusMessage(
            "Your reply cannot exceed 5,000 characters.",
            "error"
        );
        return;
    }

    const ticket = adminSupportTicketsCache.find(
        item => item.ticket_id === ticketId
    );

    if (normalizeAdminStatus(ticket?.status) === "closed") {
        setAdminSupportStatusMessage(
            "This report is closed. Change its status before replying.",
            "error"
        );
        return;
    }

    const originalButtonText =
        adminSupportReplyButton?.textContent || "Send Reply";

    if (adminSupportReplyButton) {
        adminSupportReplyButton.disabled = true;
        adminSupportReplyButton.textContent = "Sending...";
    }

    try {
        const { error } = await nexusAdminSupabase.rpc(
            "nexus_reply_support_ticket",
            {
                p_ticket_id: ticketId,
                p_message: message
            }
        );

        if (error) throw error;

        if (adminSupportReply) {
            adminSupportReply.value = "";
        }

        await loadAdminSupportTickets();

        setAdminSupportStatusMessage(
            "Your reply has been sent.",
            "success"
        );

    } catch (error) {
        console.error(
            "Admin support reply error:",
            error
        );

        setAdminSupportStatusMessage(
            error.message || "Could not send your reply.",
            "error"
        );

    } finally {
        if (adminSupportReplyButton) {
            adminSupportReplyButton.disabled = false;
            adminSupportReplyButton.textContent =
                originalButtonText;
        }
    }
}

/* =========================================================
   UPDATE CUSTOMER SUPPORT TICKET STATUS
========================================================= */

async function updateAdminSupportTicketStatus() {
    const ticketId = selectedAdminSupportTicketId;

    const newStatus =
        normalizeAdminStatus(adminSupportStatusSelect?.value);

    if (!ticketId) {
        setAdminSupportStatusMessage(
            "Select a customer report first.",
            "error"
        );
        return;
    }

    if (
        !["open", "in_progress", "resolved", "closed"].includes(newStatus)
    ) {
        setAdminSupportStatusMessage(
            "Select a valid report status.",
            "error"
        );
        return;
    }

    const ticket = adminSupportTicketsCache.find(
        item => item.ticket_id === ticketId
    );

    if (
        ticket &&
        normalizeAdminStatus(ticket.status) === newStatus
    ) {
        setAdminSupportStatusMessage(
            "This report already has that status.",
            "info"
        );
        return;
    }

    const confirmed = window.confirm(
        `Change this customer report's status to "${getAdminSupportStatusLabel(
            newStatus
        )}"?`
    );

    if (!confirmed) return;

    const originalButtonText =
        updateAdminSupportStatusButton?.textContent || "Update Status";

    if (updateAdminSupportStatusButton) {
        updateAdminSupportStatusButton.disabled = true;
        updateAdminSupportStatusButton.textContent = "Updating...";
    }

    try {
        const { error } = await nexusAdminSupabase.rpc(
            "nexus_update_support_status",
            {
                p_ticket_id: ticketId,
                p_status: newStatus
            }
        );

        if (error) throw error;

        await loadAdminSupportTickets();

        setAdminSupportStatusMessage(
            `Report status updated to ${getAdminSupportStatusLabel(newStatus)}.`,
            "success"
        );

    } catch (error) {
        console.error(
            "Admin support status update error:",
            error
        );

        setAdminSupportStatusMessage(
            error.message || "Could not update the report status.",
            "error"
        );

    } finally {
        if (updateAdminSupportStatusButton) {
            updateAdminSupportStatusButton.disabled = false;
            updateAdminSupportStatusButton.textContent =
                originalButtonText;
        }
    }
}


/* =========================================================
   CUSTOMER SUPPORT EVENT LISTENERS
========================================================= */

// Refresh support tickets
if (
    refreshAdminSupportButton &&
    refreshAdminSupportButton.dataset.supportBound !== "true"
) {
    refreshAdminSupportButton.dataset.supportBound = "true";

    refreshAdminSupportButton.addEventListener("click", () => {
        loadAdminSupportTickets().catch(() => {});
    });
}


// Search support tickets
if (
    adminSupportTicketSearch &&
    adminSupportTicketSearch.dataset.supportBound !== "true"
) {
    adminSupportTicketSearch.dataset.supportBound = "true";

    adminSupportTicketSearch.addEventListener(
        "input",
        renderAdminSupportTicketList
    );
}


// Submit administrator reply
if (
    adminSupportReplyForm &&
    adminSupportReplyForm.dataset.supportBound !== "true"
) {
    adminSupportReplyForm.dataset.supportBound = "true";

    adminSupportReplyForm.addEventListener(
        "submit",
        submitAdminSupportReply
    );
}


// Update ticket status
if (
    updateAdminSupportStatusButton &&
    updateAdminSupportStatusButton.dataset.supportBound !== "true"
) {
    updateAdminSupportStatusButton.dataset.supportBound = "true";

    updateAdminSupportStatusButton.addEventListener(
        "click",
        updateAdminSupportTicketStatus
    );
}


// Close conversation view
if (
    closeAdminSupportConversation &&
    closeAdminSupportConversation.dataset.supportBound !== "true"
) {
    closeAdminSupportConversation.dataset.supportBound = "true";

    closeAdminSupportConversation.addEventListener(
        "click",
        resetAdminSupportConversation
    );
}


/* =========================================================
   END OF SECTION 41
   ADMIN CUSTOMER SUPPORT
========================================================= */



/* =========================================================
   43. NEXUS TIER 3 PENSION ADMINISTRATION
   SIMULATION ONLY
========================================================= */


/* =========================================================
   43.1 PENSION MANAGEMENT STATE
========================================================= */

let adminPensionAccountsCache = [];
let adminPensionRequestsCache = [];

let adminPensionRequestOffset = 0;

const ADMIN_PENSION_PAGE_SIZE = 50;

let adminPensionRequestTotal = 0;

let adminPensionSelectedHistoryRequestId = null;
let adminPensionSelectedAccount = null;


/* =========================================================
   43.2 PENSION MESSAGE HELPERS
========================================================= */

function showAdminPensionMessage(message, type = "info") {

    const element = document.getElementById(
        "adminPensionRequestsMessage"
    );

    if (!element) return;

    element.textContent = message;
    element.dataset.type = type;
}


function showAdminPensionAccountsMessage(
    message,
    type = "info"
) {

    const element = document.getElementById(
        "adminPensionAccountsMessage"
    );

    if (!element) return;

    element.textContent = message;
    element.dataset.type = type;
}


function showAdminPensionAccountActionMessage(
    message,
    type = "info"
) {

    const element = document.getElementById(
        "adminPensionAccountActionMessage"
    );

    if (!element) return;

    element.textContent = message;
    element.dataset.type = type;
}


/* =========================================================
   43.3 PENSION STATUS DISPLAY
========================================================= */

function createAdminPensionStatusCell(status) {

    const normalized = String(status || "unknown")
        .trim()
        .toLowerCase();

    const cell = document.createElement("td");

    const badge = document.createElement("span");

    badge.className =
        "nexus-pension-status status-" +
        normalized.replace(/[^a-z0-9_-]/g, "");

    badge.textContent = normalized
        .replace(/_/g, " ")
        .toUpperCase();

    cell.appendChild(badge);

    return cell;
}


function getAdminPensionClassificationLabel(account) {

    const sector = account?.member_sector || "Unverified";

    const coverage =
        account?.mandatory_scheme_status || "Unverified";

    return (
        String(sector).replace(/_/g, " ") +
        " / " +
        String(coverage).replace(/_/g, " ")
    );
}


/* =========================================================
   43.4 PENSION ACCOUNT ACTION UTILITIES
========================================================= */

function getAdminPensionAccountById(accountId) {

    return adminPensionAccountsCache.find(
        account => String(account.id) === String(accountId)
    ) || null;
}


function closeAdminPensionAccountActionPanel() {

    const panel = document.getElementById(
        "adminPensionAccountActionPanel"
    );

    const form = document.getElementById(
        "adminPensionAccountActionForm"
    );

    if (form) {
        form.reset();
    }

    if (panel) {
        panel.hidden = true;
    }

    adminPensionSelectedAccount = null;

    showAdminPensionAccountActionMessage("");
}


function updateAdminPensionClassificationFields() {

    const sectorInput = document.getElementById(
        "adminPensionMemberSector"
    );

    const mandatoryInput = document.getElementById(
        "adminPensionMandatoryScheme"
    );

    if (!sectorInput || !mandatoryInput) return;

    if (sectorInput.value === "informal") {

        mandatoryInput.value = "not_covered";

        mandatoryInput.disabled = true;

    } else {

        mandatoryInput.disabled = false;

    }
}



function getAdminPensionAccountActionDetails(account, action) {

    const details = {
        activate: {
            title: "Activate Pension Account",
            description:
                "This moves the pending pension account to active status. It does not configure subaccounts or enable contributions."
        },

        configure: {
            title: "Verify Classification and Configure Subaccounts",
            description:
                "Verify the member's sector and mandatory scheme coverage. The database will create the required zero-balance subaccounts and move the account to operational status."
        },

        suspend: {
            title: "Suspend Pension Account",
            description:
                "This suspends the operational account and its active subaccounts. Existing balances will not be changed."
        },

        reactivate: {
            title: "Reactivate Pension Account",
            description:
                "This requests reactivation of a suspended pension account. Existing balances will not be changed."
        },

        close: {
            title: "Close Pension Account",
            description:
                "This closes an eligible pension account. The database applies its closure rules. No balance will be withdrawn, transferred or cleared."
        },

        reopen: {
            title: "Reopen Permanently Closed Pension Account",
            description:
                "This restores the account and its subaccounts to the statuses recorded in the original closure audit. Existing balances will not be changed. No payment or ledger transaction will be initiated."
        }
    };

    return details[action] || {
        title: "Pension Account Action",
        description: "Select a valid account action."
    };
}



/* =========================================================
   43.5 OPEN PENSION ACCOUNT ACTION PANEL
========================================================= */

function openAdminPensionAccountActionPanel(accountId, action) {

    const account = getAdminPensionAccountById(accountId);

    if (!account) {

        alert("The selected pension account could not be found.");

        return;
    }
   
   
   const allowedActions = [
      "activate",
      "configure",
      "suspend",
      "reactivate",
      "close",
      "reopen"
   ];


    if (!allowedActions.includes(action)) {

        alert("Invalid pension account action.");

        return;
    }

    const status = normalizeAdminStatus(account.status);

    
const actionAllowed =
    (
        action === "activate" &&
        status === "pending"
    ) ||
    (
        action === "configure" &&
        status === "active"
    ) ||
    (
        action === "suspend" &&
        status === "operational"
    ) ||
    (
        action === "reactivate" &&
        status === "suspended"
    ) ||
    (
        action === "close" &&
        ["operational", "suspended"].includes(status)
    ) ||
    (
        action === "reopen" &&
        status === "closed"
    );


    if (!actionAllowed) {

        alert(
            "This action is not available for the account's current status."
        );

        return;
    }

    const panel = document.getElementById(
        "adminPensionAccountActionPanel"
    );

    const form = document.getElementById(
        "adminPensionAccountActionForm"
    );

    const title = document.getElementById(
        "adminPensionAccountActionTitle"
    );

    const description = document.getElementById(
        "adminPensionAccountActionDescription"
    );

    const accountIdInput = document.getElementById(
        "adminPensionSelectedAccountId"
    );

    const actionInput = document.getElementById(
        "adminPensionSelectedAction"
    );

    const accountNumberElement = document.getElementById(
        "adminPensionSelectedAccountNumber"
    );

    const accountStatusElement = document.getElementById(
        "adminPensionSelectedAccountStatus"
    );

    const memberElement = document.getElementById(
        "adminPensionSelectedMember"
    );

    const classificationFields = document.getElementById(
        "adminPensionClassificationFields"
    );

    const sectorInput = document.getElementById(
        "adminPensionMemberSector"
    );

    const mandatoryInput = document.getElementById(
        "adminPensionMandatoryScheme"
    );

    const submitButton = document.getElementById(
        "adminPensionAccountActionSubmit"
    );

    if (
        !panel ||
        !form ||
        !title ||
        !description ||
        !accountIdInput ||
        !actionInput ||
        !classificationFields ||
        !submitButton
    ) {

        showAdminPensionAccountsMessage(
            "The pension account action interface is incomplete. Check the Pension Management HTML section.",
            "error"
        );

        return;
    }

    const actionDetails =
        getAdminPensionAccountActionDetails(account, action);

    adminPensionSelectedAccount = account;

    form.reset();

    accountIdInput.value = account.id;
    actionInput.value = action;

    title.textContent = actionDetails.title;

    description.textContent =
        actionDetails.description;

    if (accountNumberElement) {

        accountNumberElement.textContent =
            account.account_number || "—";
    }

    if (accountStatusElement) {

        accountStatusElement.textContent =
            String(account.status || "unknown")
                .replace(/_/g, " ")
                .toUpperCase();
    }

    if (memberElement) {

        memberElement.textContent =
            account._member_name || "Unknown Member";
    }

    classificationFields.hidden =
        action !== "configure";

    if (action === "configure") {

        if (sectorInput) {

            sectorInput.value =
                account.member_sector || "";
        }

        if (mandatoryInput) {

            mandatoryInput.value =
                account.mandatory_scheme_status || "";
        }

        updateAdminPensionClassificationFields();
    }

    
submitButton.textContent =
    action === "activate"
        ? "Activate Account"
        : action === "configure"
            ? "Verify and Configure"
            : action === "suspend"
                ? "Suspend Account"
                : action === "reactivate"
                    ? "Reactivate Account"
                    : action === "close"
                        ? "Close Account"
                        : "Reopen Account";


    submitButton.disabled = false;

    showAdminPensionAccountActionMessage("");

    panel.hidden = false;

    panel.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


/* =========================================================
   43.6 EXECUTE PENSION ACCOUNT ACTION
========================================================= */

async function executeAdminPensionAccountAction() {

    const accountIdInput = document.getElementById(
        "adminPensionSelectedAccountId"
    );

    const actionInput = document.getElementById(
        "adminPensionSelectedAction"
    );

    const noteInput = document.getElementById(
        "adminPensionAccountActionNote"
    );

    const submitButton = document.getElementById(
        "adminPensionAccountActionSubmit"
    );

    const accountId = accountIdInput?.value;

    const action = actionInput?.value;

    const note = noteInput?.value.trim() || null;

    if (!accountId || !action) {

        showAdminPensionAccountActionMessage(
            "The selected account or action is missing.",
            "error"
        );

        return;
    }

    if (note && note.length > 500) {

        showAdminPensionAccountActionMessage(
            "The administrator note cannot exceed 500 characters.",
            "error"
        );

        return;
    }

    const account = getAdminPensionAccountById(accountId);

    if (!account) {

        showAdminPensionAccountActionMessage(
            "The selected pension account is no longer available. Refresh the account list.",
            "error"
        );

        return;
    }

    const currentStatus = normalizeAdminStatus(account.status);

    
const actionRules = {
    activate: {
        status: "pending",
        rpc: "admin_activate_nexus_pension_account",
        description: "activate this pending pension account"
    },

    configure: {
        status: "active",
        rpc: "admin_configure_nexus_pension_subaccounts",
        description: "verify classification and configure this pension account"
    },

    suspend: {
        status: "operational",
        rpc: "admin_suspend_nexus_pension_account",
        description: "suspend this operational pension account"
    },

    reactivate: {
        status: "suspended",
        rpc: "admin_reactivate_nexus_pension_account",
        description: "reactivate this suspended pension account"
    },

    close: {
        statuses: ["operational", "suspended"],
        rpc: "admin_close_nexus_pension_account",
        description: "permanently close this pension account"
    },

    reopen: {
        status: "closed",
        rpc: "admin_reopen_closed_nexus_pension_account",
        description: "reopen this permanently closed pension account"
    }
};

    const rule = actionRules[action];

    if (!rule) {

        showAdminPensionAccountActionMessage(
            "Invalid pension account action.",
            "error"
        );

        return;
    }

    const statusIsValid =
        rule.status
            ? currentStatus === rule.status
            : rule.statuses.includes(currentStatus);

    if (!statusIsValid) {

        showAdminPensionAccountActionMessage(
            "The account status has changed. Refresh the account list before continuing.",
            "error"
        );

        return;
    }

    let rpcParameters = {
        p_account_id: accountId,
        p_note: note
    };

    if (action === "configure") {

        const sectorInput = document.getElementById(
            "adminPensionMemberSector"
        );

        const mandatoryInput = document.getElementById(
            "adminPensionMandatoryScheme"
        );

        const sector = sectorInput?.value;

        const mandatoryStatus = mandatoryInput?.value;

        if (!["formal", "informal"].includes(sector)) {

            showAdminPensionAccountActionMessage(
                "Select the member's verified sector.",
                "error"
            );

            return;
        }

        if (
            !["covered", "not_covered"].includes(
                mandatoryStatus
            )
        ) {

            showAdminPensionAccountActionMessage(
                "Select the verified mandatory scheme coverage status.",
                "error"
            );

            return;
        }

        if (
            sector === "informal" &&
            mandatoryStatus !== "not_covered"
        ) {

            showAdminPensionAccountActionMessage(
                "Informal-sector configuration requires verified non-coverage by a mandatory pension scheme.",
                "error"
            );

            return;
        }

        rpcParameters = {
            p_account_id: accountId,
            p_member_sector: sector,
            p_mandatory_scheme_status: mandatoryStatus,
            p_note: note
        };
    }

    let confirmationMessage =
        "Are you sure you want to " +
        rule.description +
        "?\n\n" +
        "Account: " +
        (account.account_number || accountId) +
        "\nCurrent status: " +
        currentStatus.toUpperCase() +
        "\n\n";

    
if (action === "close") {

    confirmationMessage +=
        "The database will apply its pension account closure rules. No money will be withdrawn, transferred or cleared.";

} else if (action === "reopen") {

    confirmationMessage +=
        "The account and its subaccounts will be restored to the statuses recorded in the original closure audit. Existing balances will remain unchanged. No payment, withdrawal, transfer or ledger posting will occur.";

} else if (action === "suspend") {

    confirmationMessage +=
        "The account and its active subaccounts will be suspended. Balances will remain unchanged.";

} else if (action === "reactivate") {

    confirmationMessage +=
        "This requests reactivation of the suspended account. Balances will remain unchanged.";

} else if (action === "configure") {

    confirmationMessage +=
        "This creates the required zero-balance subaccounts and changes the account status to operational.\n\n" +
        "Formal sector: retirement subaccount.\n" +
        "Informal sector: retirement and personal savings subaccounts.";

} else if (action === "activate") {

    confirmationMessage +=
        "This changes the account status from pending to active. Classification and subaccount configuration will remain a separate step.";
}


    confirmationMessage +=
        "\n\nThis is a simulation-only pension management action. No real money will be processed.";

    if (!window.confirm(confirmationMessage)) return;

    const originalButtonText =
        submitButton?.textContent || "Submit";

    if (submitButton) {

        submitButton.disabled = true;

        submitButton.textContent = "Processing...";
    }

    showAdminPensionAccountActionMessage(
        "Submitting the administrator action securely...",
        "info"
    );

    try {

        const {
            data,
            error
        } = await nexusAdminSupabase.rpc(
            rule.rpc,
            rpcParameters
        );

        if (error) throw error;

        if (!data || data.success !== true) {

            throw new Error(
                data?.message ||
                "The pension account action was unsuccessful."
            );
        }

        if (
            data.real_money_enabled === true ||
            data.payment_received === true ||
            data.pension_balance_credited === true ||
            data.ledger_posted === true
        ) {

            throw new Error(
                "Unexpected financial response. Stop and verify the database before continuing."
            );
        }

        showAdminPensionAccountActionMessage(
            data.message ||
            "Pension account action completed successfully.",
            "success"
        );

        showAdminPensionAccountsMessage(
            data.message ||
            "Pension account action completed successfully.",
            "success"
        );

        alert(
            data.message ||
            "Pension account action completed successfully."
        );

        closeAdminPensionAccountActionPanel();

        await loadAdminPensionAccounts();

    } catch (error) {

        console.error(
            "Pension account lifecycle action error:",
            error
        );

        showAdminPensionAccountActionMessage(
            error.message ||
            "The pension account action could not be completed.",
            "error"
        );

        alert(
            "Pension account action failed:\n\n" +
            (error.message || "Unknown error")
        );

    } finally {

        if (submitButton) {

            submitButton.disabled = false;

            submitButton.textContent = originalButtonText;
        }
    }
}


/* =========================================================
   43.7 LOAD PENSION DASHBOARD
========================================================= */

async function loadAdminPensionDashboard() {

    const accountsTable = document.getElementById(
        "adminPensionAccountsTable"
    );

    const requestsTable = document.getElementById(
        "adminPensionRequestsTable"
    );

    if (!accountsTable || !requestsTable) return;

    showAdminPensionAccountsMessage(
        "Loading pension accounts..."
    );

    showAdminPensionMessage(
        "Loading contribution requests..."
    );

    await Promise.allSettled([
        loadAdminPensionAccounts(),
        loadAdminPensionRequests()
    ]);
}


/* =========================================================
   43.8 LOAD PENSION ACCOUNTS
========================================================= */

async function loadAdminPensionAccounts() {

    const table = document.getElementById(
        "adminPensionAccountsTable"
    );

    if (!table) return;

    try {

        const {
            data: accounts,
            error: accountError
        } = await nexusAdminSupabase
            .from("nexus_pension_accounts")
            .select(
                "id, user_id, account_number, scheme_code, currency, balance, status, member_sector, mandatory_scheme_status, classification_verified_at, created_at"
            )
            .order("created_at", {
                ascending: false
            })
            .limit(200);

        if (accountError) throw accountError;

        adminPensionAccountsCache = accounts || [];

        const accountIds = adminPensionAccountsCache.map(
            account => account.id
        );

        const userIds = [
            ...new Set(
                adminPensionAccountsCache.map(
                    account => account.user_id
                )
            )
        ];

        let profiles = [];
        let subaccounts = [];

        if (userIds.length > 0) {

            const {
                data,
                error
            } = await nexusAdminSupabase
                .from("profiles")
                .select(
                    "id, full_name, member_id, email, phone"
                )
                .in("id", userIds);

            if (error) throw error;

            profiles = data || [];
        }

        if (accountIds.length > 0) {

            const {
                data,
                error
            } = await nexusAdminSupabase
                .from("nexus_pension_subaccounts")
                .select(
                    "account_id, sub_account_type, balance, status, currency"
                )
                .in("account_id", accountIds);

            if (error) throw error;

            subaccounts = data || [];
        }

        const profileMap = new Map(
            profiles.map(profile => [
                profile.id,
                profile
            ])
        );

        const subaccountMap = new Map();

        subaccounts.forEach(subaccount => {

            if (!subaccountMap.has(subaccount.account_id)) {

                subaccountMap.set(
                    subaccount.account_id,
                    []
                );
            }

            subaccountMap
                .get(subaccount.account_id)
                .push(subaccount);

        });

        table.replaceChildren();

        let operationalCount = 0;
        let totalRecordedBalance = 0;

        adminPensionAccountsCache.forEach(account => {

            const profile =
                profileMap.get(account.user_id) || {};

            const accountSubaccounts =
                subaccountMap.get(account.id) || [];

            account._member_name =
                profile.full_name || "Unknown Member";

            const balance = getAdminNumber(
                account.balance
            );

            totalRecordedBalance += balance;

            if (
                normalizeAdminStatus(account.status) ===
                "operational"
            ) {
                operationalCount++;
            }

            const row = document.createElement("tr");

            row.appendChild(
                createAdminTableCell(account.account_number)
            );

            row.appendChild(
                createAdminTableCell(
                    profile.full_name || "Unknown Member"
                )
            );

            row.appendChild(
                createAdminTableCell(profile.member_id)
            );

            row.appendChild(
                createAdminTableCell(
                    account.member_sector || "Unverified"
                )
            );

            row.appendChild(
                createAdminTableCell(
                    account.mandatory_scheme_status ||
                    "Unverified"
                )
            );

            const subaccountCell =
                document.createElement("td");

            if (accountSubaccounts.length === 0) {

                subaccountCell.textContent =
                    "No subaccounts";

            } else {

                subaccountCell.textContent =
                    accountSubaccounts.map(item => {

                        const type = String(
                            item.sub_account_type || ""
                        ).replace(/_/g, " ");

                        return (
                            type +
                            " (" +
                            String(item.status || "unknown") +
                            "): " +
                            formatNexusAdminMoney(item.balance)
                        );

                    }).join(" | ");
            }

            row.appendChild(subaccountCell);

            row.appendChild(
                createAdminTableCell(
                    formatNexusAdminMoney(balance)
                )
            );

            row.appendChild(
                createAdminPensionStatusCell(
                    account.status
                )
            );

            row.appendChild(
                createAdminTableCell(
                    formatAdminDate(account.created_at)
                )
            );

            const actionsCell =
                document.createElement("td");

            const actionGroup =
                document.createElement("div");

            actionGroup.className =
                "nexus-pension-action-group";

            const status = normalizeAdminStatus(
                account.status
            );

            const actions = [];

            if (status === "pending") {

                actions.push({
                    action: "activate",
                    label: "Activate"
                });

            } else if (status === "active") {

                actions.push({
                    action: "configure",
                    label: "Verify & Configure"
                });

            } else if (status === "operational") {

                actions.push({
                    action: "suspend",
                    label: "Suspend"
                });

                actions.push({
                    action: "close",
                    label: "Close"
                });

            
} else if (status === "suspended") {

    actions.push({
        action: "reactivate",
        label: "Reactivate"
    });

    actions.push({
        action: "close",
        label: "Close"
    });

} else if (status === "closed") {

    actions.push({
        action: "reopen",
        label: "Reopen"
    });
}


            if (actions.length === 0) {

                const unavailable = document.createElement("span");

                unavailable.textContent =
                    status === "closed"
                        ? "Permanently closed"
                        : "No actions available";

                actionsCell.appendChild(unavailable);

            } else {

                actions.forEach(item => {

                    const button =
                        document.createElement("button");

                    button.type = "button";

                    button.textContent = item.label;

                    button.className =
                        "nexus-pension-account-action";

                    if (item.action === "close") {

                        button.classList.add(
                            "nexus-pension-reject"
                        );
                    }

                    button.addEventListener(
                        "click",
                        () => openAdminPensionAccountActionPanel(
                            account.id,
                            item.action
                        )
                    );

                    actionGroup.appendChild(button);

                });

                actionsCell.appendChild(actionGroup);
            }

            row.appendChild(actionsCell);

            table.appendChild(row);

        });

        if (adminPensionAccountsCache.length === 0) {

            showAdminTableMessage(
                "adminPensionAccountsTable",
                10,
                "No pension accounts have been created."
            );
        }

        const accountCountElement =
            document.getElementById(
                "adminPensionAccountCount"
            );

        const operationalElement =
            document.getElementById(
                "adminPensionActiveAccounts"
            );

        const balanceElement =
            document.getElementById(
                "adminPensionRecordedBalance"
            );

        if (accountCountElement) {

            accountCountElement.textContent =
                adminPensionAccountsCache.length;
        }

        if (operationalElement) {

            operationalElement.textContent =
                operationalCount;
        }

        if (balanceElement) {

            balanceElement.textContent =
                formatNexusAdminMoney(
                    totalRecordedBalance
                );
        }

        showAdminPensionAccountsMessage(
            "Showing " +
            adminPensionAccountsCache.length +
            " latest pension account records.",
            "success"
        );

    } catch (error) {

        console.error(
            "Pension account loading error:",
            error
        );

        showAdminTableMessage(
            "adminPensionAccountsTable",
            10,
            "Unable to load pension accounts: " +
            error.message
        );

        showAdminPensionAccountsMessage(
            "Pension account loading failed: " +
            error.message,
            "error"
        );
    }
}


/* =========================================================
   43.9 LOAD CONTRIBUTION REQUESTS
========================================================= */

async function loadAdminPensionRequests() {

    const table = document.getElementById(
        "adminPensionRequestsTable"
    );

    if (!table) return;

    showAdminTableMessage(
        "adminPensionRequestsTable",
        9,
        "Loading contribution requests..."
    );

    const status = document.getElementById(
        "adminPensionRequestStatus"
    )?.value || null;

    const search = document.getElementById(
        "adminPensionRequestSearch"
    )?.value.trim() || null;

    try {

        const {
            data,
            error
        } = await nexusAdminSupabase.rpc(
            "admin_list_nexus_pension_contribution_requests",
            {
                p_status: status,
                p_search: search,
                p_limit: ADMIN_PENSION_PAGE_SIZE,
                p_offset: adminPensionRequestOffset
            }
        );

        if (error) throw error;

        adminPensionRequestsCache =
            Array.isArray(data) ? data : [];

        adminPensionRequestTotal =
            adminPensionRequestsCache.length > 0
                ? Number(
                    adminPensionRequestsCache[0].total_count
                ) || 0
                : 0;

        renderAdminPensionRequests();

        updateAdminPensionPagination();

        const requestCountElement =
            document.getElementById(
                "adminPensionRequestCount"
            );

        if (requestCountElement) {

            requestCountElement.textContent =
                adminPensionRequestTotal;
        }

        const badge = document.getElementById(
            "pensionRequestBadge"
        );

        const pendingCount =
            adminPensionRequestsCache.filter(request =>
                ["submitted", "under_review"].includes(
                    normalizeAdminStatus(
                        request.request_status
                    )
                )
            ).length;

        if (badge) {

            badge.textContent = pendingCount;

            badge.hidden = pendingCount === 0;
        }

        showAdminPensionMessage(
            adminPensionRequestTotal +
            " matching contribution request(s) found.",
            "success"
        );

    } catch (error) {

        console.error(
            "Pension contribution request loading error:",
            error
        );

        showAdminTableMessage(
            "adminPensionRequestsTable",
            9,
            "Unable to load contribution requests: " +
            error.message
        );

        showAdminPensionMessage(
            error.message ||
            "Unable to load contribution requests.",
            "error"
        );
    }
}


/* =========================================================
   43.10 RENDER CONTRIBUTION REQUESTS
========================================================= */

function renderAdminPensionRequests() {

    const table = document.getElementById(
        "adminPensionRequestsTable"
    );

    if (!table) return;

    table.replaceChildren();

    if (adminPensionRequestsCache.length === 0) {

        showAdminTableMessage(
            "adminPensionRequestsTable",
            9,
            "No contribution requests match your search."
        );

        return;
    }

    adminPensionRequestsCache.forEach(request => {

        const row = document.createElement("tr");

        row.appendChild(
            createAdminTableCell(
                request.request_reference
            )
        );

        row.appendChild(
            createAdminTableCell(
                request.member_name
            )
        );

        row.appendChild(
            createAdminTableCell(
                request.member_id
            )
        );

        row.appendChild(
            createAdminTableCell(
                getAdminPensionClassificationLabel({
                    member_sector: request.member_sector,
                    mandatory_scheme_status:
                        request.mandatory_scheme_status
                })
            )
        );

        row.appendChild(
            createAdminTableCell(
                formatNexusAdminMoney(request.amount)
            )
        );

        row.appendChild(
            createAdminTableCell(
                request.member_note || "—"
            )
        );

        row.appendChild(
            createAdminPensionStatusCell(
                request.request_status
            )
        );

        row.appendChild(
            createAdminTableCell(
                formatAdminDateTime(request.created_at)
            )
        );

        const actionsCell =
            document.createElement("td");

        const actionGroup =
            document.createElement("div");

        actionGroup.className =
            "nexus-pension-action-group";

        const currentStatus =
            normalizeAdminStatus(
                request.request_status
            );

        const canReview = [
            "submitted",
            "under_review"
        ].includes(currentStatus);

        if (canReview) {

            const acceptButton =
                document.createElement("button");

            acceptButton.type = "button";

            acceptButton.className =
                "nexus-pension-accept";

            acceptButton.textContent =
                "Accept for Future Processing";

            acceptButton.addEventListener(
                "click",
                () => reviewAdminPensionRequest(
                    request.request_id,
                    "accept",
                    acceptButton
                )
            );

            actionGroup.appendChild(acceptButton);

            const rejectButton =
                document.createElement("button");

            rejectButton.type = "button";

            rejectButton.className =
                "nexus-pension-reject";

            rejectButton.textContent = "Reject";

            rejectButton.addEventListener(
                "click",
                () => reviewAdminPensionRequest(
                    request.request_id,
                    "reject",
                    rejectButton
                )
            );

            actionGroup.appendChild(rejectButton);
        }

        const historyButton =
            document.createElement("button");

        historyButton.type = "button";

        historyButton.className =
            "nexus-pension-history";

        historyButton.textContent =
            "View History";

        historyButton.addEventListener(
            "click",
            () => loadAdminPensionRequestHistory(
                request.request_id
            )
        );

        actionGroup.appendChild(historyButton);

        actionsCell.appendChild(actionGroup);

        row.appendChild(actionsCell);

        table.appendChild(row);

    });
}


/* =========================================================
   43.11 REQUEST PAGINATION
========================================================= */

function updateAdminPensionPagination() {

    const previousButton =
        document.getElementById(
            "adminPensionPreviousPage"
        );

    const nextButton =
        document.getElementById(
            "adminPensionNextPage"
        );

    const information =
        document.getElementById(
            "adminPensionPaginationInfo"
        );

    const currentPage =
        Math.floor(
            adminPensionRequestOffset /
            ADMIN_PENSION_PAGE_SIZE
        ) + 1;

    const totalPages = Math.max(
        1,
        Math.ceil(
            adminPensionRequestTotal /
            ADMIN_PENSION_PAGE_SIZE
        )
    );

    if (information) {

        information.textContent =
            "Page " +
            currentPage +
            " of " +
            totalPages +
            " — " +
            adminPensionRequestTotal +
            " matching requests";
    }

    if (previousButton) {

        previousButton.disabled =
            adminPensionRequestOffset <= 0;
    }

    if (nextButton) {

        nextButton.disabled =
            adminPensionRequestOffset +
            ADMIN_PENSION_PAGE_SIZE >=
            adminPensionRequestTotal;
    }
}


/* =========================================================
   43.12 REVIEW CONTRIBUTION REQUEST
========================================================= */

async function reviewAdminPensionRequest(
    requestId,
    decision,
    button
) {

    if (!requestId) {

        alert("Contribution request ID is missing.");

        return;
    }

    if (!["accept", "reject"].includes(decision)) {

        alert("Invalid pension review decision.");

        return;
    }

    const request =
        adminPensionRequestsCache.find(
            item => item.request_id === requestId
        );

    if (!request) {

        alert("Contribution request could not be found.");

        return;
    }

    const administratorNote =
        document.getElementById(
            "adminPensionReviewNote"
        )?.value.trim() || null;

    const actionDescription =
        decision === "accept"
            ? "accept this request for future processing"
            : "reject this request";

    const confirmed = window.confirm(
        "Are you sure you want to " +
        actionDescription +
        "?\n\n" +
        "Request: " +
        request.request_reference +
        "\nAmount: " +
        formatNexusAdminMoney(request.amount) +
        "\n\n" +
        "IMPORTANT: This decision does not receive money, " +
        "credit a pension balance or post a financial ledger entry."
    );

    if (!confirmed) return;

    const originalText =
        button?.textContent || "Review";

    if (button) {

        button.disabled = true;

        button.textContent = "Processing...";
    }

    showAdminPensionMessage(
        "Recording the administrator's decision..."
    );

    try {

        const {
            data,
            error
        } = await nexusAdminSupabase.rpc(
            "admin_review_nexus_pension_contribution_request",
            {
                p_request_id: requestId,
                p_decision: decision,
                p_administrator_note: administratorNote
            }
        );

        if (error) throw error;

        if (!data || data.success !== true) {

            throw new Error(
                data?.message ||
                "The pension request review was unsuccessful."
            );
        }

        if (
            data.payment_received !== false ||
            data.pension_balance_credited !== false
        ) {

            throw new Error(
                "Unexpected financial response. Stop and verify the database result."
            );
        }

        alert(
            data.message ||
            "Pension contribution request reviewed successfully."
        );

        const noteInput = document.getElementById(
            "adminPensionReviewNote"
        );

        if (noteInput) {
            noteInput.value = "";
        }

        await loadAdminPensionRequests();

        await loadAdminPensionRequestHistory(requestId);

    } catch (error) {

        console.error(
            "Pension contribution review error:",
            error
        );

        alert(
            "Unable to review pension request: " +
            error.message
        );

        showAdminPensionMessage(
            error.message ||
            "The pension request could not be reviewed.",
            "error"
        );

    } finally {

        if (button) {

            button.disabled = false;

            button.textContent = originalText;
        }
    }
}


/* =========================================================
   43.13 LOAD CONTRIBUTION REQUEST HISTORY
========================================================= */

async function loadAdminPensionRequestHistory(requestId) {

    if (!requestId) return;

    const panel = document.getElementById(
        "adminPensionHistoryPanel"
    );

    const table = document.getElementById(
        "adminPensionHistoryTable"
    );

    if (!panel || !table) return;

    adminPensionSelectedHistoryRequestId =
        requestId;

    panel.hidden = false;

    showAdminTableMessage(
        "adminPensionHistoryTable",
        5,
        "Loading request history..."
    );

    panel.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

    try {

        const {
            data,
            error
        } = await nexusAdminSupabase.rpc(
            "admin_get_nexus_pension_contribution_request_history",
            {
                p_request_id: requestId
            }
        );

        if (error) throw error;

        const history =
            Array.isArray(data) ? data : [];

        const firstRecord =
            history.length > 0
                ? history[0]
                : null;

        const referenceElement =
            document.getElementById(
                "adminPensionHistoryReferenceValue"
            );

        const amountElement =
            document.getElementById(
                "adminPensionHistoryAmount"
            );

        const statusElement =
            document.getElementById(
                "adminPensionHistoryStatus"
            );

        const headingElement =
            document.getElementById(
                "adminPensionHistoryReference"
            );

        if (referenceElement) {

            referenceElement.textContent =
                firstRecord?.request_reference || "—";
        }

        if (headingElement) {

            headingElement.textContent =
                firstRecord?.request_reference
                    ? "History for " +
                      firstRecord.request_reference
                    : "Selected contribution request";
        }

        if (amountElement) {

            amountElement.textContent =
                firstRecord
                    ? formatNexusAdminMoney(
                        firstRecord.request_amount
                    )
                    : "—";
        }

        if (statusElement) {

            statusElement.textContent =
                firstRecord?.request_status || "—";
        }

        table.replaceChildren();

        const historyEntries =
            history.filter(item => item.audit_id);

        if (historyEntries.length === 0) {

            showAdminTableMessage(
                "adminPensionHistoryTable",
                5,
                "No audit history entries were found for this request."
            );

            return;
        }

        historyEntries.forEach(entry => {

            const row = document.createElement("tr");

            row.appendChild(
                createAdminTableCell(
                    formatAdminDateTime(
                        entry.audit_created_at
                    )
                )
            );

            row.appendChild(
                createAdminTableCell(
                    entry.audit_action
                )
            );

            row.appendChild(
                createAdminTableCell(
                    entry.actor_role
                )
            );

            row.appendChild(
                createAdminTableCell(
                    entry.description
                )
            );

            const detailsCell =
                document.createElement("td");

            const details = document.createElement("pre");

            details.textContent =
                entry.details
                    ? JSON.stringify(
                        entry.details,
                        null,
                        2
                    )
                    : "—";

            detailsCell.appendChild(details);

            row.appendChild(detailsCell);

            table.appendChild(row);

        });

    } catch (error) {

        console.error(
            "Pension request history error:",
            error
        );

        showAdminTableMessage(
            "adminPensionHistoryTable",
            5,
            "Unable to load request history: " +
            error.message
        );
    }
}


/* =========================================================
   43.14 PENSION EVENT LISTENERS
========================================================= */

// Refresh pension records

const refreshAdminPensionButton =
    document.getElementById(
        "refreshAdminPensionButton"
    );

if (
    refreshAdminPensionButton &&
    refreshAdminPensionButton.dataset.pensionBound !== "true"
) {

    refreshAdminPensionButton.dataset.pensionBound =
        "true";

    refreshAdminPensionButton.addEventListener(
        "click",
        async function() {

            refreshAdminPensionButton.disabled = true;

            const originalText =
                refreshAdminPensionButton.textContent;

            refreshAdminPensionButton.textContent =
                "Refreshing...";

            try {

                await loadAdminPensionDashboard();

            } finally {

                refreshAdminPensionButton.disabled = false;

                refreshAdminPensionButton.textContent =
                    originalText;
            }
        }
    );
}


// Pension account action form

const adminPensionAccountActionForm =
    document.getElementById(
        "adminPensionAccountActionForm"
    );

if (
    adminPensionAccountActionForm &&
    adminPensionAccountActionForm.dataset.pensionBound !== "true"
) {

    adminPensionAccountActionForm.dataset.pensionBound =
        "true";

    adminPensionAccountActionForm.addEventListener(
        "submit",
        async function(event) {

            event.preventDefault();

            await executeAdminPensionAccountAction();
        }
    );
}


// Classification sector selection

const adminPensionMemberSector =
    document.getElementById(
        "adminPensionMemberSector"
    );

if (
    adminPensionMemberSector &&
    adminPensionMemberSector.dataset.pensionBound !== "true"
) {

    adminPensionMemberSector.dataset.pensionBound =
        "true";

    adminPensionMemberSector.addEventListener(
        "change",
        updateAdminPensionClassificationFields
    );
}


// Close account action panel

[
    "adminPensionAccountActionClose",
    "adminPensionAccountActionCancel"
].forEach(elementId => {

    const button = document.getElementById(elementId);

    if (
        button &&
        button.dataset.pensionBound !== "true"
    ) {

        button.dataset.pensionBound = "true";

        button.addEventListener(
            "click",
            closeAdminPensionAccountActionPanel
        );
    }
});


// Search contribution requests

const adminPensionSearchForm =
    document.getElementById(
        "adminPensionSearchForm"
    );

if (
    adminPensionSearchForm &&
    adminPensionSearchForm.dataset.pensionBound !== "true"
) {

    adminPensionSearchForm.dataset.pensionBound =
        "true";

    adminPensionSearchForm.addEventListener(
        "submit",
        async function(event) {

            event.preventDefault();

            adminPensionRequestOffset = 0;

            await loadAdminPensionRequests();
        }
    );
}


// Clear search

const clearAdminPensionSearch =
    document.getElementById(
        "clearAdminPensionSearch"
    );

if (
    clearAdminPensionSearch &&
    clearAdminPensionSearch.dataset.pensionBound !== "true"
) {

    clearAdminPensionSearch.dataset.pensionBound =
        "true";

    clearAdminPensionSearch.addEventListener(
        "click",
        async function() {

            const searchInput =
                document.getElementById(
                    "adminPensionRequestSearch"
                );

            const statusInput =
                document.getElementById(
                    "adminPensionRequestStatus"
                );

            if (searchInput) {
                searchInput.value = "";
            }

            if (statusInput) {
                statusInput.value = "";
            }

            adminPensionRequestOffset = 0;

            await loadAdminPensionRequests();
        }
    );
}


// Status filter

const adminPensionRequestStatus =
    document.getElementById(
        "adminPensionRequestStatus"
    );

if (
    adminPensionRequestStatus &&
    adminPensionRequestStatus.dataset.pensionBound !== "true"
) {

    adminPensionRequestStatus.dataset.pensionBound =
        "true";

    adminPensionRequestStatus.addEventListener(
        "change",
        async function() {

            adminPensionRequestOffset = 0;

            await loadAdminPensionRequests();
        }
    );
}


// Previous page

const adminPensionPreviousPage =
    document.getElementById(
        "adminPensionPreviousPage"
    );

if (
    adminPensionPreviousPage &&
    adminPensionPreviousPage.dataset.pensionBound !== "true"
) {

    adminPensionPreviousPage.dataset.pensionBound =
        "true";

    adminPensionPreviousPage.addEventListener(
        "click",
        async function() {

            if (adminPensionRequestOffset <= 0) return;

            adminPensionRequestOffset =
                Math.max(
                    0,
                    adminPensionRequestOffset -
                    ADMIN_PENSION_PAGE_SIZE
                );

            await loadAdminPensionRequests();
        }
    );
}


// Next page

const adminPensionNextPage =
    document.getElementById(
        "adminPensionNextPage"
    );

if (
    adminPensionNextPage &&
    adminPensionNextPage.dataset.pensionBound !== "true"
) {

    adminPensionNextPage.dataset.pensionBound =
        "true";

    adminPensionNextPage.addEventListener(
        "click",
        async function() {

            if (
                adminPensionRequestOffset +
                ADMIN_PENSION_PAGE_SIZE >=
                adminPensionRequestTotal
            ) {
                return;
            }

            adminPensionRequestOffset +=
                ADMIN_PENSION_PAGE_SIZE;

            await loadAdminPensionRequests();
        }
    );
}


// Close contribution request history panel

const closeAdminPensionHistory =
    document.getElementById(
        "closeAdminPensionHistory"
    );

if (
    closeAdminPensionHistory &&
    closeAdminPensionHistory.dataset.pensionBound !== "true"
) {

    closeAdminPensionHistory.dataset.pensionBound =
        "true";

    closeAdminPensionHistory.addEventListener(
        "click",
        function() {

            const panel = document.getElementById(
                "adminPensionHistoryPanel"
            );

            if (panel) {
                panel.hidden = true;
            }

            adminPensionSelectedHistoryRequestId = null;
        }
    );
}


/* =========================================================
   END OF SECTION 43
   NEXUS TIER 3 PENSION ADMINISTRATION
========================================================= */



/* =========================================================
   43.15 PENSION TEST ALLOCATION RULE MANAGEMENT
   AUTHENTICATED ADMINISTRATOR ONLY
   SIMULATION ONLY — NO BALANCE MODIFICATIONS
========================================================= */

const NEXUS_PENSION_ALLOCATION_STATE_KEY =
    "nexus_pension_test_allocation_setup_v1";

let nexusPensionAllocationSetupState = {};

try {
    nexusPensionAllocationSetupState = JSON.parse(
        localStorage.getItem(
            NEXUS_PENSION_ALLOCATION_STATE_KEY
        ) || "{}"
    );

    if (
        !nexusPensionAllocationSetupState ||
        typeof nexusPensionAllocationSetupState !== "object" ||
        Array.isArray(nexusPensionAllocationSetupState)
    ) {
        nexusPensionAllocationSetupState = {};
    }

} catch (error) {
    console.warn(
        "Pension allocation browser state unavailable:",
        error
    );
}


/* ---------------------------------------------------------
   43.15.1 SAVE SETUP PROGRESS
--------------------------------------------------------- */

function saveNexusPensionAllocationSetupState() {

    try {

        localStorage.setItem(
            NEXUS_PENSION_ALLOCATION_STATE_KEY,
            JSON.stringify(
                nexusPensionAllocationSetupState
            )
        );

        return true;

    } catch (error) {

        console.error(
            "Could not save Pension allocation progress:",
            error
        );

        return false;
    }
}


/* ---------------------------------------------------------
   43.15.2 CREATE ADMIN ALLOCATION PANEL
--------------------------------------------------------- */

function initializeNexusPensionAllocationPanel() {

    const pensionPage = document.getElementById(
        "page-pension"
    );

    if (!pensionPage) {
        console.error(
            "Pension dashboard page was not found."
        );
        return;
    }

    if (
        document.getElementById(
            "nexusPensionAllocationSetupPanel"
        )
    ) {
        return;
    }

    const panel = document.createElement("section");

    panel.id = "nexusPensionAllocationSetupPanel";

    panel.style.cssText = `
        background: #ffffff;
        border: 1px solid #dce5ed;
        border-radius: 14px;
        padding: 22px;
        margin: 0 0 24px 0;
        box-shadow: 0 4px 16px rgba(15, 35, 55, 0.05);
    `;

    const heading = document.createElement("h3");

    heading.textContent =
        "Pension Allocation Rules";

    heading.style.cssText = `
        margin: 0 0 8px 0;
        color: #12324a;
        font-size: 19px;
    `;

    const description = document.createElement("p");

    description.textContent =
        "Configure and approve the TEST MODE contribution allocation rules. " +
        "These rules control how simulated Pension contributions are divided.";

    description.style.cssText = `
        color: #64748b;
        line-height: 1.6;
        margin: 0 0 18px 0;
    `;

    const rulesContainer = document.createElement("div");

    rulesContainer.style.cssText = `
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 14px;
        margin-bottom: 18px;
    `;

    const formalCard = document.createElement("div");

    formalCard.style.cssText = `
        background: #f5f8fc;
        border: 1px solid #dce5ed;
        border-radius: 10px;
        padding: 16px;
    `;

    formalCard.innerHTML = `
        <strong style="color:#12324a;">
            Formal Sector — Covered
        </strong>
        <p style="margin:10px 0 0;color:#334155;">
            Retirement: <strong>100%</strong>
        </p>
    `;

    const informalCard = document.createElement("div");

    informalCard.style.cssText = `
        background: #f5f8fc;
        border: 1px solid #dce5ed;
        border-radius: 10px;
        padding: 16px;
    `;

    informalCard.innerHTML = `
        <strong style="color:#12324a;">
            Informal Sector — Not Covered
        </strong>
        <p style="margin:10px 0 0;color:#334155;">
            Retirement: <strong>70%</strong>
        </p>
        <p style="margin:5px 0 0;color:#334155;">
            Personal Savings: <strong>30%</strong>
        </p>
    `;

    rulesContainer.append(
        formalCard,
        informalCard
    );

    const simulationNotice = document.createElement("p");

    simulationNotice.textContent =
        "TEST MODE ONLY. Creating or approving these rules does not collect money, " +
        "credit balances, transfer funds, or post financial transactions.";

    simulationNotice.style.cssText = `
        background: #fff8e8;
        border: 1px solid #f1d9a5;
        border-radius: 8px;
        padding: 12px;
        color: #805b16;
        font-size: 13px;
        line-height: 1.5;
        margin: 0 0 16px 0;
    `;

    const actionButton = document.createElement("button");

    actionButton.id =
        "createNexusPensionAllocationRulesButton";

    actionButton.type = "button";

    actionButton.className =
        "admin-action-button";

    actionButton.textContent =
        "Create and Approve TEST Rules";

    actionButton.style.cssText = `
        background: #087443;
        color: #ffffff;
        border: 0;
        border-radius: 8px;
        padding: 12px 18px;
        font-weight: 600;
        cursor: pointer;
        min-height: 44px;
    `;

    const message = document.createElement("div");

    message.id = "nexusPensionAllocationSetupMessage";

    message.setAttribute("role", "status");

    message.style.cssText = `
        margin-top: 14px;
        font-size: 14px;
        line-height: 1.6;
        color: #475569;
        white-space: pre-line;
    `;

    panel.append(
        heading,
        description,
        rulesContainer,
        simulationNotice,
        actionButton,
        message
    );

    pensionPage.prepend(panel);

    actionButton.addEventListener(
        "click",
        executeNexusPensionAllocationSetup
    );

    updateNexusPensionAllocationPanelStatus();
}


/* ---------------------------------------------------------
   43.15.3 DISPLAY CURRENT SETUP PROGRESS
--------------------------------------------------------- */

function updateNexusPensionAllocationPanelStatus() {

    const message = document.getElementById(
        "nexusPensionAllocationSetupMessage"
    );

    if (!message) return;

    const formalApproved =
        nexusPensionAllocationSetupState.formal?.status ===
        "approved";

    const informalApproved =
        nexusPensionAllocationSetupState.informal?.status ===
        "approved";

    if (formalApproved && informalApproved) {

        message.style.color = "#087443";

        message.textContent =
            "Both allocation rules have been approved in this browser's setup record.\n" +
            "Formal: 100% Retirement.\n" +
            "Informal: 70% Retirement and 30% Personal Savings.";

    } else if (formalApproved || informalApproved) {

        message.style.color = "#805b16";

        message.textContent =
            "Partial progress saved. The remaining allocation rule still needs approval.";

    } else {

        message.style.color = "#475569";

        message.textContent =
            "Both TEST allocation rules are awaiting setup.";
    }
}


/* ---------------------------------------------------------
   43.15.4 CREATE OR APPROVE ONE ALLOCATION RULE
--------------------------------------------------------- */

async function processNexusPensionAllocationRule(
    ruleKey,
    configuration
) {

    let savedRule =
        nexusPensionAllocationSetupState[ruleKey] || null;

    if (
        savedRule?.status === "approved" &&
        savedRule?.rule_id
    ) {
        return {
            success: true,
            already_approved: true,
            rule_id: savedRule.rule_id
        };
    }


    /* CREATE DRAFT IF ONE IS NOT ALREADY SAVED */

    if (!savedRule?.rule_id) {

        const {
            data,
            error
        } = await nexusAdminSupabase.rpc(
            "admin_create_nexus_pension_test_allocation_rule",
            {
                p_member_sector:
                    configuration.member_sector,

                p_mandatory_scheme_status:
                    configuration.mandatory_scheme_status,

                p_allocations:
                    configuration.allocations,

                p_note:
                    "NEXUS WEALTH PARTNERS approved TEST MODE allocation configuration."
            }
        );

        if (error) throw error;

        if (
            !data ||
            data.success !== true ||
            !data.rule_id
        ) {
            throw new Error(
                data?.message ||
                "The Pension allocation draft could not be created."
            );
        }

        savedRule = {
            rule_id: data.rule_id,
            status: "draft"
        };

        nexusPensionAllocationSetupState[ruleKey] =
            savedRule;

        saveNexusPensionAllocationSetupState();

        if (
            data.simulation_only !== true ||
            data.balances_modified !== false ||
            data.requires_administrator_approval !== true ||
            Number(data.allocation_total) !== 100
        ) {
            throw new Error(
                "Unexpected allocation creation response. " +
                "The rule was not approved. Verify its database record."
            );
        }
    }


    /* APPROVE THE DRAFT */

    const {
        data: approvalData,
        error: approvalError
    } = await nexusAdminSupabase.rpc(
        "admin_approve_nexus_pension_test_allocation_rule",
        {
            p_rule_id: savedRule.rule_id,

            p_note:
                "Administrator-approved NEXUS Pension TEST MODE allocation."
        }
    );

    if (approvalError) throw approvalError;

    if (
        !approvalData ||
        approvalData.success !== true ||
        approvalData.status !== "approved"
    ) {
        throw new Error(
            approvalData?.message ||
            "The Pension allocation rule could not be approved."
        );
    }

    if (
        approvalData.simulation_only !== true ||
        approvalData.balances_modified !== false ||
        Number(approvalData.allocation_total) !== 100
    ) {
        throw new Error(
            "Unexpected approval response. Stop and verify the database."
        );
    }

    nexusPensionAllocationSetupState[ruleKey] = {
        rule_id: savedRule.rule_id,
        status: "approved"
    };

    saveNexusPensionAllocationSetupState();

    return {
        success: true,
        already_approved: false,
        rule_id: savedRule.rule_id
    };
}


/* ---------------------------------------------------------
   43.15.5 EXECUTE BOTH ALLOCATION RULES
--------------------------------------------------------- */

async function executeNexusPensionAllocationSetup() {

    const button = document.getElementById(
        "createNexusPensionAllocationRulesButton"
    );

    const message = document.getElementById(
        "nexusPensionAllocationSetupMessage"
    );

    if (!button || !message) return;

    if (button.disabled) return;

    const confirmed = window.confirm(
        "APPROVE NEXUS PENSION TEST ALLOCATION RULES?\n\n" +
        "FORMAL — COVERED\n" +
        "100% Retirement\n\n" +
        "INFORMAL — NOT COVERED\n" +
        "70% Retirement\n" +
        "30% Personal Savings\n\n" +
        "This action creates and approves TEST MODE allocation rules only.\n" +
        "It does not collect or move money."
    );

    if (!confirmed) return;

    const originalText = button.textContent;

    button.disabled = true;

    button.textContent =
        "Processing Allocation Rules...";

    message.style.color = "#475569";

    message.textContent =
        "Verifying administrator permissions...";

    try {

        // Recheck the authenticated administrator.
        await getNexusSettingsAdmin();


        /* FORMAL SECTOR RULE */

        message.textContent =
            "Creating and approving the Formal Sector rule...";

        await processNexusPensionAllocationRule(
            "formal",
            {
                member_sector: "formal",

                mandatory_scheme_status: "covered",

                allocations: [
                    {
                        sub_account_type: "retirement",
                        allocation_percentage: 100
                    }
                ]
            }
        );


        /* INFORMAL SECTOR RULE */

        message.textContent =
            "Formal rule approved.\n" +
            "Creating and approving the Informal Sector rule...";

        await processNexusPensionAllocationRule(
            "informal",
            {
                member_sector: "informal",

                mandatory_scheme_status: "not_covered",

                allocations: [
                    {
                        sub_account_type: "retirement",
                        allocation_percentage: 70
                    },
                    {
                        sub_account_type: "personal_savings",
                        allocation_percentage: 30
                    }
                ]
            }
        );


        updateNexusPensionAllocationPanelStatus();

        message.style.color = "#087443";

        message.textContent =
            "SUCCESS: Both Pension TEST allocation rules have been created and approved.\n\n" +
            "Formal — Covered: 100% Retirement.\n" +
            "Informal — Not Covered: 70% Retirement and 30% Personal Savings.\n\n" +
            "No member balances were modified.";

        alert(
            "Both NEXUS Pension TEST allocation rules have been approved successfully."
        );

    } catch (error) {

        console.error(
            "NEXUS Pension allocation setup error:",
            error
        );

        message.style.color = "#b42318";

        message.textContent =
            "Allocation setup stopped:\n" +
            (error.message || "Unknown error") +
            "\n\nAny successfully completed earlier step has been retained in this browser's setup record.";

        alert(
            "Pension allocation setup could not be completed:\n\n" +
            (error.message || "Unknown error")
        );

    } finally {

        button.disabled = false;

        button.textContent = originalText;

        updateNexusPensionAllocationPanelStatus();
    }
}


/* ---------------------------------------------------------
   43.15.6 INITIALIZE PANEL
--------------------------------------------------------- */

initializeNexusPensionAllocationPanel();


/* =========================================================
   END OF SECTION 43.15
   PENSION TEST ALLOCATION RULE MANAGEMENT
========================================================= */




/* =========================================================
   40. START ADMIN DASHBOARD
========================================================= */

checkAdminSession();

console.log(
    "Nexus Wealth Partners Admin Dashboard initialized."
);
