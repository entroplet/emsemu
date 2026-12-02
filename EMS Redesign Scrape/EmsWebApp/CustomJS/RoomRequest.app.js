var hcCustom = hcCustom || {};

hcCustom.AppStart = function () {
    $.getScript("customjs/hc_custom_config.js", function () {
        try {
            ////------------ Element Specific Adjustments ------------
            var onElementReady = function (element) {
                return new Promise((resolve) => {
                    var waitForElement = function () {
                        if ($(element)[0]) {
                            resolve();
                        } else {
                            window.requestAnimationFrame(waitForElement);
                        }
                    };
                    waitForElement();
                });
            };

            //if (roomRequestModel.templateRules()["AllowInvitations"]) {
            //    //Google Calendar
            //    //$("span:contains('Calendaring Details')").text('Google Calendar Details');
            //    $("label[for='subject']").text("Title");
            //    $("label[for='message']").text("Description");
            //    //hcCustom.EMSlblCalendar = $("label:contains('Add to Calendar/Send Invitations')");
            //    //hcCustom.EMSlblCalendar.html(hcCustom.EMSlblCalendar.html().replace('Add to Calendar/Send Invitations','Add to Google Calendar/Send Invitations to Attendees'));
            //    $("#add-to-calendar:checked").click(); //Sets No Invite as default
            //    $("#private").parent().hide(); //Hides "Private" Checkbox
            //    $("#calendaring-details-panel > .panel-body").prepend(hcCustom.strCalMessageHTML);
            //    $("div[data-bind*='PAMServiceError']:eq(0)").text(hcCustom.strAttendeeText);

            //    //Restore Random Recurrence
            //    onElementReady("#recurrence-pattern-dropdown")
            //        .then(() => {
            //            $("#recurrence-pattern-dropdown").append('<option value="random">Random</option>');
            //            $("#recurrence-pattern-dropdown").on("change", function () {
            //                switch (roomRequestModel.recurrence.recurrenceType()) {
            //                    case "random":
            //                        $("#calendaring-details-panel").hide();
            //                        break;
            //                    default:
            //                        $("#calendaring-details-panel").show();
            //                        break;
            //                }
            //            });
            //            $("button:contains('Remove Recurrence')").click(function () {
            //                $("#calendaring-details-panel").show();
            //            });
            //            $("#recurrence-apply-btn").click(function () {
            //                if (roomRequestModel.recurrence.recurrenceType() === "random" && roomRequestModel.recurrence.tempRecurrenceCount() > 0 && !hcCustom.bolCalendarAlert) {
            //                    alert(hcCustom.strRecurrence);
            //                    hcCustom.bolCalendarAlert = true;
            //                }
            //            });
            //        });
            //}

            //Remove "Ghost" Publicity Option
            //onElementReady("select#6")
            //    .then(() => {
            //        $("select#6 option[value='2']").remove();
            //        //Set default of Calendar Posting
            //        if (roomRequestModel.templateId() === hcCustom.EMSvarCalendarTemplateId) {
            //            $("select#6").val('1');
            //            roomRequestModel.reservationDetails.userDefinedFields.Udfs().find(x => x.Id() === 6).Answer(parseInt($(hcCustom.EMSselInvoice).find("option").filter(function () { return $(this).html() === "1"; }).val()));
            //        }
            //    });
            //-------------------------------------------

            //Guest Room Customizations
            var formatTime = function (chrono) {
                var chronos = [];
                chrono = new Date(chrono);
                chronos.hour = chrono.getHours();
                chronos.minute = chrono.getMinutes();
                chronos.string = "";
                if (chronos.hour < 10) { chronos.string = "0" + chronos.hour + ":"; }
                else if (chronos.hour > 9 && chronos.hour < 13) { chronos.string = chronos.hour + ":"; }
                else { chronos.string = chronos.hour - 12 < 10 ? "0" + (chronos.hour - 12) + ":" : chronos.hour + ":"; }
                chronos.string += chronos.minute < 10 ? "0" + chronos.minute : chronos.minute;
                return chronos.string += chronos.hour < 12 ? " AM" : " PM";
            };
            var hcDivGuestRoom = '';
            //if (roomRequestModel.templateId() === hcCustom.EMSvarGuestTemplateId || roomRequestModel.templateId() === hcCustom.EMSvarCateringTemplateId) {
            if (roomRequestModel.templateId() === hcCustom.EMSvarGuestTemplateId) {
                //Disable Time Adjustments
                onElementReady("#removeRecurrence")
                    .then(() => {
                        console.log("ready");
                        $("#removeRecurrence").click(function () {
                            $(".time-container").not("[id]").hide();
                        });
                    });

                $(".time-container").hide();
                $("#recurrence-time-section").hide();
                $(".date-container").after(`
                    <div class="time-container">
                    <div class="filter-label-column col-sm-8 col-md-8"><label class="control-label ">Check-in Time</label></div>${formatTime(roomRequestModel.templateRules()["StartTime"])}
                    <div style="clear:both"></div>
                    <div class="filter-label-column col-sm-8 col-md-8"><label class="control-label ">Check-out Time</label></div>${formatTime(roomRequestModel.templateRules()["EndTime"])}
                    </div>`);
                // }

                //Checkbox for personal guest room reservations.
                hcDivGuestRoom += `
                <div class='row'>
                        <div style="padding: 0 15px;" class="checkbox">
                            <label>
                                <input type="checkbox" id='${hcCustom.chkExternal}'/>
                This is a personal reservation. (A department account will not be charged; an invoice will be sent instead.)
                </label>
                        </div>
                </div>`;//End Checkbox

                //Hide internal use only Select control
                hcCustom.EMSselInvoice = $(`#${$(`label:contains('${hcCustom.EMSvarGuestUdfLabel}')`).attr("for")}`)[0];
                $(hcCustom.EMSselInvoice).parent().hide();
            }
            //-------------------------------------------

            //Terms And Condition
            //if (hcCustom.EMSvarTermsTemplateIds.includes(roomRequestModel.templateId())) {
            if (roomRequestModel.templateRules().TermsAndConditions.trim().length > 0) {
                var C19 = `
                <div class="panel panel-default">
                    <div class="panel-heading">
                        <span>Terms and Conditions</span>
                    </div>
                    <div class="panel-body">
                        <div class="row">
                            <div id="hc-custom-terms" class="col-xs-9" style="max-width:931px;text-align:justify">
                        </div>
                    </div>
                </div>`;
                $(C19).insertAfter(hcCustom.EMSdivReservation_RoomRequest);
                $("#hc-custom-terms").html(roomRequestModel.templateRules().TermsAndConditions);
                $("#hc-custom-terms").html($("#hc-custom-terms").text());
                $("[data-target='#tc-modal']").replaceWith("<a>Terms and Conditions</a>");
            }
            //-------------------------------------------

            hcCustom.EMStxtBilling = $('[data-bind*="textInput: reservationDetails.billingReference"]');

            //If Billing is required. Fill in new objects.
            if ((hcCustom.EMStxtBilling.prop('required') && vems.roomRequest.pageMode === hcCustom.EMSvarPageModeRoomRequest) || (roomRequestModel.templateId() === hcCustom.EMSvarCateringTemplateId && vems.roomRequest.pageMode === hcCustom.EMSvarPageModeServiceOnly)) {
                //Ensure billing section is shown for Catering service requests
                $(hcCustom.EMSdivReservation_RoomRequest).show();
                $(`${hcCustom.EMSdivReservation_RoomRequest} > div`).show();
                //Hide EMS Department Account Fields
                $("div > div.panel-body > div.row", hcCustom.EMSdivReservation_RoomRequest).hide();

                //create container for custom validation fields
                var hcDiv = `
            <div id="${hcCustom.divLoading}" class="events-loading-overlay">
                <img class="loading-animation" src="Images/Loading.gif">
            </div>
            <div class='row'>
                <div style="padding: 0 15px 10px;">${hcCustom.strBillingMessage}</div>
            </div>
            <div class='row' style="padding: 0 15px;" id='${hcCustom.divCustomRow}'>
			</div>`;

                hcDiv += hcDivGuestRoom;

                //Append controls to page
                $("div > div.panel-body", hcCustom.EMSdivReservation_RoomRequest).css("position", "relative");
                $("div > div.panel-body", hcCustom.EMSdivReservation_RoomRequest).append(hcDiv);

                hcCustom.AddRow(0);

                //Visual adjustment for Terms and conditions
                $("div.row > div.col-xs-12 > div > div.checkbox").css("padding", "0 15px 30px");
                $("div.row > div.col-xs-12 > div > div.checkbox").css("margin", "0");
                $("div.row > div.col-xs-12 > div > div.checkbox > label").addClass("required");

                //Hide EMS Submit Button and insert custom buttom
                $(hcCustom.EMSbtnSubmit_RoomRequest).last().before(`<button type="button" class="btn ${hcCustom.btnSubmit}">Create Reservation</button>`);
                $(hcCustom.EMSbtnSubmit_RoomRequest).remove();
                $(`button.${hcCustom.btnSubmit}`).addClass("btn-success");

                //------- Create Action Listeners -------
                //Submit Click
                $(`button.${hcCustom.btnSubmit}`).click(function () {
                    //Personal stay is submitted without cost center validation

                    if ($(`#${hcCustom.chkExternal}`).is(':checked')) {
                        $(hcCustom.EMStxtBilling).val("EXTERNAL");
                        //Indicate that Invoice should be sent.
                        roomRequestModel.reservationDetails.userDefinedFields.Udfs().find(x => x.Id() === parseInt(hcCustom.EMSselInvoice.id)).Answer(parseInt($(hcCustom.EMSselInvoice).find("option").filter(function () { return $(this).html() === "Yes"; }).val()));
                        hcCustom.submitReservation();
                    }
                    else {
                        hcCustom.preValidationErrors = {};
                        hcCustom.preValidationErrors.Department = false;
                        hcCustom.preValidationErrors.Allocation = 0;
                        hcCustom.preValidationErrors.Msg = [];
                        $.each(hcCustom.intBillingItems, function (index, value) {
                            if ($(`#${hcCustom.txtCostCenter}${value}`).val() === "") {
                                hcCustom.preValidationErrors.Department = true;
                                var linenum = index + 1;
                                hcCustom.preValidationErrors.Msg.push(`Line ${linenum}: Department Account is required`);
                            }
                            hcCustom.preValidationErrors.Allocation += parseFloat($(`#${hcCustom.selPercent}${value}`).val());
                        });

                        if (hcCustom.preValidationErrors.Allocation < .999) {
                            hcCustom.preValidationErrors.Msg.push("Total Allocation must equal 100%");
                            $(`select[id*='${hcCustom.selPercent}']`).addClass("required");
                        } else if (hcCustom.preValidationErrors.Allocation > 1) {
                            hcCustom.preValidationErrors.Msg.push("Total Allocation cannot exceed 100%");
                            $(`select[id*='${hcCustom.selPercent}']`).addClass("required");
                        }

                        if (hcCustom.preValidationErrors.Msg.length === 0) {
                            hcCustom.ValidateBilling();
                        } else {
                            hcCustom.renderMessages(hcCustom.preValidationErrors.Msg, "danger");
                        }
                    }
                });

                //External Charge
                $(`#${hcCustom.chkExternal}`).click(function () {
                    //Get Row Numbers
                    $.each(hcCustom.intBillingItems, function (index, value) {
                        if ($(`#${hcCustom.chkExternal}`).is(':checked')) {
                            if (index > 0) {
                                hcCustom.RemoveRow(value);
                            } else {
                                $(`#${hcCustom.txtActivity}${value}`).prop("disabled", true);
                                $(`#${hcCustom.txtCostCenter}${value}`).prop("disabled", true);
                                $(`#${hcCustom.selPercent}${value}`).prop("disabled", true);
                                $(`#${hcCustom.txtCostCenter}${value}-error`).text("");
                                $(`#${hcCustom.txtActivity}${value}-error`).text("");
                                $(`#${hcCustom.btnAdd}${value}`).prop("disabled", true);
                                $(`#${hcCustom.txtActivity}${value}`).removeAttr("required");
                                $(`#${hcCustom.txtActivity}${value}`).removeClass("required");
                                $(`#${hcCustom.txtActivity}${value}-error`).text("");
                            }
                        }
                        else {
                            $(`#${hcCustom.txtActivity}${value}`).prop("required", "required");
                            $(`#${hcCustom.txtActivity}${value}`).prop("disabled", false);
                            $(`#${hcCustom.txtCostCenter}${value}`).prop("disabled", false);
                            $(`#${hcCustom.selPercent}${value}`).prop("disabled", false);
                            $(`#${hcCustom.btnAdd}${value}`).prop('disabled', false);
                        }
                    });
                });
                //-------------------------------------------
            }
            else {
                $("#reservation-details-billing").hide();
                hcCustom.EMStxtBilling.attr("disabled", "disabled");
                //Hide EMS Submit Button and insert custom buttom
                $(hcCustom.EMSbtnSubmit_RoomRequest).before(`<button type="button" class="btn ${hcCustom.btnSubmit}">Create Reservation</button>`);
                $(hcCustom.EMSbtnSubmit_RoomRequest).remove();
                $(`button.${hcCustom.btnSubmit}`).addClass("btn-success");
                $(`button.${hcCustom.btnSubmit}`).click(function () {
                    hcCustom.submitReservation();
                });
            }
        }
        catch (err) {
            console.error(`Custom Script Error:\n${err.message}`);
            //Nothing
        }
    });
};

hcCustom.AddRow = function (rowNum) {
    if (hcCustom.intBillingItems.length < 4 && rowNum - 1 === $(`#${hcCustom.divCustomRow} > :last`).data("index") || hcCustom.intBillingItems.length === 0) {
        var strRow = `<div class='row' id='hc-custom-div-row${rowNum}' data-index='${rowNum}'>
                <div class="col-xs-12 col-md-3 text-nowrap">
                    <label for="${hcCustom.txtCostCenter}${rowNum}" class="required">Department Account</label>
                    <input id="${hcCustom.txtCostCenter}${rowNum}" class="form-control" required="required"/>
                    <label id="${hcCustom.txtCostCenter}${rowNum}-error" for="${hcCustom.txtCostCenter}${rowNum}" class="error"></label>
                </div>
                <div class="col-xs-12 col-md-3 text-nowrap">
                    <label for="${hcCustom.txtActivity}${rowNum}">Activity Code</label>
                    <input id="${hcCustom.txtActivity}${rowNum}" class="form-control"/>
                    <label id="${hcCustom.txtActivity}${rowNum}-error" for="${hcCustom.txtActivity}" class="error"></label>
                </div>
                <div class="col-md-2 col-sm-12 col-xs-12">
                    <label for="${hcCustom.selPercent}${rowNum}">Allocation</label>
                    <select id="${hcCustom.selPercent}${rowNum}" class="form-control">
                    <option value="1">100%</option>
                    <option value=".75">75%</option>
                    <option value=".5">50%</option>
                    <option value=".333">33.3%</option>
                    <option value=".25">25%</option>
                    </select>
                    <label id="${hcCustom.selPercent}${rowNum}-error" for="${hcCustom.selPercent}${rowNum}" class="error"></label>
                </div>
                <div style="float:right; padding-right:15px;">
                <label>&nbsp;</label><br/>
                    <button type="button" id="${hcCustom.btnRemove}${rowNum}" class="btn btn-danger">—</button>
                &emsp;
                <button type="button" id="${hcCustom.btnAdd}${rowNum}" class="btn btn-info">＋</button>
                </div>
                </div>`;

        $(`#${hcCustom.divCustomRow}`).append(strRow);

        if (hcCustom.intBillingItems.length === 0) {
            $(`#${hcCustom.btnRemove}${rowNum}`).prop('disabled', true);
        }

        if (hcCustom.intBillingItems.length === 3) {
            $(`#${hcCustom.btnAdd}${rowNum}`).prop('disabled', true);
        }

        if (hcCustom.intBillingItems.length === 1) {
            $(`#${hcCustom.btnRemove}` + $(`#${hcCustom.divCustomRow}> :first`).data("index")).prop('disabled', false);
        }

        //Hide error ui elements when text is inputed
        //$("#" + hcCustom.txtCostCenter + rowNum + ",#" + hcCustom.txtActivity + rowNum).on("input", function (event) {
        // if (event.target.id === hcCustom.txtActivity + rowNum) {
        $(`#${hcCustom.txtActivity}${rowNum}`).on("change", function () {
            $(`#${hcCustom.txtActivity}${rowNum}`).removeClass("required");
            $(`#${hcCustom.txtActivity}${rowNum}-error`).text("");
            //}
        });

        //Hide error ui elements when allocation is changed
        $(`#${hcCustom.selPercent}${rowNum}`).on("change", function () {
            $(`select[id*='${hcCustom.selPercent}']`).removeClass("required");
        });

        var intNext = parseInt(rowNum) + 1;
        //Button: Add Row
        $(`#${hcCustom.btnAdd}${rowNum}`).click(function () {
            $(`#${hcCustom.btnAdd}${rowNum}`).prop('disabled', true);
            hcCustom.AddRow(intNext);
        });

        //Button: Remove Row
        $(`#${hcCustom.btnRemove}${rowNum}`).click(function () {
            hcCustom.RemoveRow(rowNum);
        });

        hcCustom.intBillingItems.push(rowNum);
        hcCustom.AdjustAllocation();
    }
};

hcCustom.RemoveRow = function (rowNum) {
    if (hcCustom.intBillingItems.length > 1) {
        $(`#hc-custom-div-row${rowNum}`).remove();
        var index = $(`#${hcCustom.divCustomRow}> :last`).data("index");
        if ($(`#${hcCustom.divCustomRow}> :last`).data("index") === $("#" + hcCustom.divCustomRow + "> :first").data("index")) {
            $(`#${hcCustom.btnRemove}${index}`).prop('disabled', true);
        }
        $(`#${hcCustom.btnAdd}${index}`).prop('disabled', false);
        hcCustom.intBillingRemove = rowNum;
        hcCustom.intBillingItems = hcCustom.intBillingItems.filter(hcCustom.RemovalFilter);
        hcCustom.AdjustAllocation();
    }
};

hcCustom.AdjustAllocation = function () {
    var allocation;
    $.each(hcCustom.intBillingItems, function (index, value) {
        switch (hcCustom.intBillingItems.length) {
            case 2:
                allocation = ".5";
                break;
            case 3:
                allocation = ".333";
                break;
            case 4:
                allocation = ".25";
                break;
            default:
                allocation = "1";
                break;
        }
        $("#" + hcCustom.selPercent + value).val(allocation);
    });
    $(`select[id*='${hcCustom.selPercent}']`).removeClass("required");
};

hcCustom.RemovalFilter = function (rowNum) {
    return rowNum !== hcCustom.intBillingRemove;
};

hcCustom.ValidateBilling = function () {
    var self = {};
    self.hcJSON = [];
    hcCustom.intBillingItems.forEach(function (value, i) {
        $(`#${hcCustom.txtCostCenter}${value}`).val($(`#${hcCustom.txtCostCenter}${value}`).val().trim());
        $(`#${hcCustom.txtActivity}${value}`).val($(`#${hcCustom.txtActivity}${value}`).val().toLowerCase().startsWith("act") ? $(`#${hcCustom.txtActivity}${value}`).val().trim() : "");
        switch (i) {
            case 0:
                self.hcJObject = {
                    Department: $(`#${hcCustom.txtCostCenter}${value}`).val(),
                    Activity: $(`#${hcCustom.txtActivity}${value}`).val(),
                    Percentage: $(`#${hcCustom.selPercent}${value}`).val(),
                    Function: "Verification"
                };
                break;
            default:
                self.hcJObject = {
                    Department: $(`#${hcCustom.txtCostCenter}${value}`).val(),
                    Activity: $(`#${hcCustom.txtActivity}${value}`).val(),
                    Percentage: $(`#${hcCustom.selPercent}${value}`).val()
                };
                break;
        }
        self.hcJSON.push(self.hcJObject);
    });

    //console.log(JSON.stringify(hcJSON));

    //vems.pageLoading(true);
    $("#" + hcCustom.divLoading).show();

    //Send Data for Validation
    $.ajax({
        url: hcCustom.ValidatorURL,
        type: 'POST',
        data: JSON.stringify(self.hcJSON),
        dataType: 'json',
        contentType: "application/json",
        success: function (hcResponse) {
            $("#" + hcCustom.divLoading).hide();
            //JSON Elements : Department, Activity, isValidPair
            self.Msg = [];
            self.MsgType = "danger";
            try {
                self.billingInfo = "";
                $.each(hcCustom.intBillingItems, function (index, value) {
                    self.linenum = index + 1;
                    if (!hcResponse[index].Department) {
                        $(`#${hcCustom.txtCostCenter}${value}-error`).show();
                        $(`#${hcCustom.txtCostCenter}${value}-error`).text("Please enter a valid department account.");
                        self.Msg.push(`Line ${self.linenum}: Department Code is invalid`);
                    }
                    if (!hcResponse[index].Activity) {
                        //Highlight input field
                        if (!$("#" + hcCustom.txtActivity + value).hasClass("required")) {
                            $("#" + hcCustom.txtActivity + value).addClass("required");
                        }
                        $(`#${hcCustom.txtActivity}${value}-error`).text("Please enter a valid activity code.");
                        $(`#${hcCustom.txtActivity}${value}-error`).show();
                        self.Msg.push(`Line ${self.linenum}: Activity Code is invalid`);
                    }
                    if (hcResponse[index].Department && hcResponse[index].Activity) {
                        //if (!hcResponse[index].isValidPair) {
                        if (hcCustom.intBillingItems.length === 1 && $(`#${hcCustom.txtActivity}${value}`).val().length < 1) {
                            self.billingInfo = `${$(`#${hcCustom.txtCostCenter}${value}`).val().toUpperCase()};`;
                        } else {
                            self.billingInfo += `${$(`#${hcCustom.txtCostCenter}${value}`).val().toUpperCase().trim()},`
                                + `${$(`#${hcCustom.txtActivity}${value}`).val().trim()}`
                                + `${$(`#${hcCustom.selPercent}${value}`).val()};`;
                        }
                        /*}
                        else {
                            self.Msg = ["Line " + self.linenum + ": Invalid combination:<br>This Department Account and Activity Code pair cannot be used."];
                        }*/
                    }
                });
            }
            catch (err) {
                console.error(`Custom Script Error:\n${err.message}`);
                self.Msg = ["Unable to Validate Billing Information"];
            }
            if (self.Msg.length === 0) {
                hcCustom.EMStxtBilling.val(self.billingInfo.substring(0, self.billingInfo.length - 1));
                hcCustom.submitReservation();
            }
            else {
                hcCustom.renderMessages(self.Msg, self.MsgType);
            }
        },
        error: function () {
            //vems.pageLoading(false);
            $("#" + hcCustom.divLoading).hide();
            vems.showToasterMessage('', "Unable to Validate Billing Information", 'danger');
        }
    });
};

hcCustom.renderMessages = function (msg, msgtype) {
    var ErrMsg = '';
    $.each(msg, function (index, value) {
        ErrMsg += value;
        if (index < msg.length - 1) {
            ErrMsg += '<br/><br/>';
        }
    });
    if (ErrMsg) {
        //messageTypes: 'success'|'danger'|'info'|'warning'
        vems.showToasterMessage('', ErrMsg, msgtype);
    }
};

hcCustom.submitReservation = function () {
    let boolSubmit = true
    //Check That Party Service Information is Filled
    if (roomRequestModel.templateId() === 29 && ($("[id$='-udf-46-0'][required]:not(.valid)").length > 0 ||
        $("select[id$='-udf-46-0'] option[value='']:selected").length > 0 || typeof roomRequestModel.serviceOrders().find(x => x.CategoryId() === 46) == "undefined")) {
        vems.showToasterMessage('',
            `${roomRequestModel.services().AvailableCategories().find(x => x.CategoryId() === 46).CategoryDescription()} information is required.`, 'danger');
        $('a[href="#services"]').tab('show');
        boolSubmit = false;
    }
    else if (roomRequestModel.templateId() === 1) {
        //AV Validation
        if (typeof hcCustom.avValidation == "undefined") {
            $("input[id$='-udf-6-0']").on("blur", function () {
                const fields = $("input[id$='-udf-6-0']");
                let empty = true;
                fields.each(function () {
                    if ($(this).val().trim().length > 0)
                        empty = false;
                });
                fields.prop("required", !empty);
            });
            hcCustom.avValidation = true;
        }
        $("input[id$='-udf-6-0']").prop("required", typeof roomRequestModel.serviceOrders().find(x => x.CategoryId() === 6) != "undefined");
        if ($("[id$='-udf-6-0'][required]:not(.valid)").length > 0 && typeof roomRequestModel.serviceOrders().find(x => x.CategoryId() === 6) == "undefined") {
            vems.showToasterMessage('',
                `${roomRequestModel.services().AvailableCategories().find(x => x.CategoryId() === 6).CategoryDescription()} service selection is required.`, 'danger');
            $('a[href="#services"]').tab('show');
            boolSubmit = false;
        }
    }

    if (boolSubmit) {
        hcCustom.EMStxtBilling.change(); //Simulate text input. Required for direct value assignment to work.
        //$(hcCustom.EMSbtnSubmit_RoomRequest).last().click();
        roomRequestModel.saveReservation();
    }
};