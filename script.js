(() => {
    const toast = document.getElementById("downloadToast");
    document.querySelectorAll("[data-download-btn]").forEach((btn) => {
        btn.addEventListener("click", () => {
            if (toast) {
                toast.textContent = "Downloading CaptainPulse-1.1.apk (v1.2) — follow the 3 quick steps below to install.";
            }
        });
    });

    const menuToggle = document.getElementById("menuToggle");
    const mobileMenu = document.getElementById("mobileMenu");
    if (menuToggle && mobileMenu) {
        menuToggle.addEventListener("click", () => {
            mobileMenu.classList.toggle("open");
        });
        mobileMenu.querySelectorAll("a").forEach((link) => {
            link.addEventListener("click", () => mobileMenu.classList.remove("open"));
        });
    }

    const mockTabs = {
        Home: document.getElementById("mockTabHome"),
        Rides: document.getElementById("mockTabRides"),
        Rules: document.getElementById("mockTabRules"),
    };
    document.querySelectorAll("[data-mock-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const target = btn.getAttribute("data-mock-tab");
            document.querySelectorAll("[data-mock-tab]").forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            Object.entries(mockTabs).forEach(([key, el]) => {
                if (el) el.classList.toggle("hidden", key !== target);
            });
        });
    });

    const minInput = document.getElementById("simMinKm");
    const maxPickupInput = document.getElementById("simMaxPickup");
    const minPriceInput = document.getElementById("simMinPrice");
    const maxPriceInput = document.getElementById("simMaxPrice");
    const popupInput = document.getElementById("simPopupText");
    const outputEl = document.getElementById("simOutput");

    function evaluateDemo() {
        const minKm = parseFloat(minInput.value) || 0;
        const maxPickup = parseFloat(maxPickupInput.value) || 0;
        const minPrice = parseFloat(minPriceInput?.value) || 0;
        const maxPrice = parseFloat(maxPriceInput?.value) || 0;
        const lines = popupInput.value.split("\n").map((s) => s.trim()).filter(Boolean);

        const distRegex = /(\d{1,4}(?:\.\d{1,2})?)\s*(kms?|kilometers?|m)\b/gi;
        const distances = [];

        for (const line of lines) {
            let match;
            while ((match = distRegex.exec(line)) !== null) {
                const rawVal = parseFloat(match[1]);
                const unit = match[2].toLowerCase();
                const km = unit.startsWith("km") || unit.startsWith("kilo") ? rawVal : rawVal / 1000;
                const lower = line.toLowerCase();
                const isPickup = /(pickup|pick up|away|to reach)/.test(lower);
                const isTrip = !isPickup && /(drop|trip|ride|destination)/.test(lower);
                distances.push({ km, isPickup, isTrip });
            }
        }

        let price = "N/A";
        let fareAmount = -1;
        let pickupPlace = "Not detected";
        let dropPlace = "Not detected";

        for (const line of lines) {
            const lower = line.toLowerCase();
            const isAddOn = /(\+₹|\+rs|surge|boost|bonus|tip)/.test(lower);
            const pMatch = line.match(/(?:₹|Rs\.?|INR)\s*(\d{1,5}(?:,\d{3})*(?:\.\d{1,2})?)/i);
            if (pMatch && !isAddOn && price === "N/A") {
                price = "₹" + pMatch[1];
                fareAmount = parseFloat(pMatch[1].replace(/,/g, ""));
            }
            if (lower.startsWith("pickup:")) {
                pickupPlace = line.slice(7).trim();
            } else if (lower.startsWith("drop:")) {
                dropPlace = line.slice(5).trim();
            }
        }

        let pickupKm = -1;
        let tripKm = -1;
        for (const d of distances) {
            if (d.isPickup && (pickupKm < 0 || d.km < pickupKm)) pickupKm = d.km;
            if (!d.isPickup && d.km > tripKm) tripKm = d.km;
        }
        if (tripKm < 0 && distances.length > 0) {
            tripKm = Math.max(...distances.map((d) => d.km));
        }

        let accept = false;
        let reason = "No distance detected";
        const priceFilterActive = minPrice > 0 || maxPrice > 0;

        if (distances.length > 0) {
            if (maxPickup > 0 && pickupKm >= 0 && pickupKm > maxPickup) {
                accept = false;
                reason = `Pickup ${pickupKm.toFixed(2)} km > 0-${maxPickup.toFixed(1)} km limit`;
            } else if (tripKm < minKm) {
                accept = false;
                reason = `Trip ${tripKm.toFixed(2)} km < min ${minKm.toFixed(1)} km`;
            } else if (priceFilterActive && fareAmount < 0) {
                accept = false;
                reason = "Fare not detected for price filter";
            } else if (minPrice > 0 && fareAmount < minPrice) {
                accept = false;
                reason = `Fare ₹${fareAmount.toFixed(0)} < min ₹${minPrice.toFixed(0)}`;
            } else if (maxPrice > 0 && fareAmount > maxPrice) {
                accept = false;
                reason = `Fare ₹${fareAmount.toFixed(0)} > max ₹${maxPrice.toFixed(0)}`;
            } else {
                accept = true;
                reason = `Trip ${tripKm.toFixed(2)} km >= ${minKm.toFixed(1)} km`
                    + (fareAmount >= 0 ? ` | Fare ₹${fareAmount.toFixed(0)}` : "");
            }
        }

        const pillClass = accept ? "pass" : "skip";
        const pillText = accept ? "INSTANT ACCEPT (0ms)" : "SKIPPED (OUTSIDE RULE)";
        outputEl.innerHTML = `
            <div class="result-pill ${pillClass}">${pillText}</div>
            <div class="result-grid">
                <div><span>Decision Reason</span><strong>${escapeHtml(reason)}</strong></div>
                <div><span>Saved Fare</span><strong>${escapeHtml(price)}</strong></div>
                <div><span>Saved Pickup</span><strong>${escapeHtml(pickupPlace)}</strong></div>
                <div><span>Saved Drop</span><strong>${escapeHtml(dropPlace)}</strong></div>
            </div>
        `;
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    document.getElementById("runSimBtn")?.addEventListener("click", evaluateDemo);
    document.getElementById("presetLong")?.addEventListener("click", () => {
        popupInput.value = "New Ride Request\nPickup: Indiranagar 100ft Road\n2.2 km away\nDrop: Whitefield ITPL Gate\n5.4 km\n₹135\nAccept Ride";
        evaluateDemo();
    });
    document.getElementById("presetShort")?.addEventListener("click", () => {
        popupInput.value = "New Ride Request\nPickup: MG Road Metro\n3.5 km away\nDrop: Koramangala\n5.0 km\n₹140\nAccept Ride";
        evaluateDemo();
    });
    document.getElementById("presetUber")?.addEventListener("click", () => {
        popupInput.value = "UberGo\n+₹30 surge included\n₹145\n4 mins (1.4 km) away\nIndiranagar 100ft Rd\n18 mins (5.2 km) trip\nWhitefield Main Rd\nMatch";
        evaluateDemo();
    });

    document.getElementById("copyUpiBtn")?.addEventListener("click", async () => {
        const upi = "paytm.s4qa7s7@pty";
        const toastEl = document.getElementById("copyUpiToast");
        try {
            await navigator.clipboard.writeText(upi);
            if (toastEl) toastEl.textContent = "Copied UPI ID: " + upi;
        } catch {
            if (toastEl) toastEl.textContent = "UPI ID: " + upi;
        }
    });
})();
