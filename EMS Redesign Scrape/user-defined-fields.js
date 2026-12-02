function serviceUdfViewModel(n, t) {
    var i = this;
    if (i.containerId = ko.observable($(t.element).attr("id")),
    i.udfs = ko.observableArray([]),
    i.udfAnswers = ko.observableArray([]),
    i.screenText = {},
    i.initialized = ko.observable(!1),
    i.applyAnswers = function() {
        $.each(i.udfs(), function(n, t) {
            var r = $.grep(i.udfAnswers(), function(n) {
                return n.UdfTypeId() === t.Id()
            })[0];
            r ? t.Answer(vems.decodeHtml(r.FieldValue())) : t.DefaultAnswer() && !t.Required() && t.Answer(vems.decodeHtml(t.DefaultAnswer())),
            $.each(t.Items(), function(n, t) {
                t.ItemDescription(vems.decodeHtml(t.ItemDescription()))
            })
        }),
        i.initialized() ? ($("#" + i.containerId() + " .udf > .multiselect-container").each(function(n, t) {
            var r = ko.dataFor(t), u = $.grep(i.udfAnswers(), function(n) {
                return n.UdfTypeId() == r.Id()
            })[0], f;
            u && u.FieldValue() && r.FieldType() == 4 && r.AllowMultiSelect() && (f = $("#" + r.Id() + "-" + i.containerId()),
            f.find("input").each(function(n, t) {
                var i = u.FieldValue().split(",");
                i.indexOf(t.value) !== -1 ? ($(t).prop("checked", !0),
                $(t).change()) : ($(t).prop("checked", !1),
                $(t).change())
            }))
        }),
        $("#" + i.containerId() + " .udf .date").each(function() {
            var r = $(this)
              , f = r.attr("id").substring(0, r.attr("id").indexOf("-"))
              , u = $.grep(i.udfAnswers(), function(n) {
                return n.UdfTypeId() == f
            })[0];
            u && u.FieldValue() ? r.data("DateTimePicker").date(moment(u.FieldValue())) : r.data("DateTimePicker").date(null)
        })) : $.each(i.udfs(), function(n, t) {
            t.Answer.subscribe(function() {
                i.serviceUdfValueChanged()
            })
        })
    }
    ,
    n) {
        if (n.screenText && n.screenText.addRemoveLabel)
            i.screenText = n.screenText;
        else
            return console.error("expected screen text: addRemoveLabel"),
            !1;
        if (n.udfs)
            ko.mapping.fromJS(n.udfs, {}, i.udfs);
        else
            return console.error("missing parameter: udfs"),
            !1;
        n.udfAnswers && ko.mapping.fromJS(n.udfAnswers, {}, i.udfAnswers),
        i.applyAnswers()
    } else
        return console.error("expected parameters: udfs, screenText, udfsAnswers (optional)"),
        !1;
    i.getUdfsForSave = function(n, t) {
        var r = ko.toJS(n.UserDefinedFields), u;
        return $(r).each(function(n, t) {
            var r = $("#" + t.Id + "-" + i.containerId());
            t.FieldType == 1 && t.MultiLine && (t.Answer = r.val()),
            t.FieldType == 2 && (r.data("DateTimePicker") != undefined && r.data("DateTimePicker").date() != null ? (t.FieldValue = moment(r.data("DateTimePicker").date()._d).format("YYYY-MM-D"),
            t.Answer = t.FieldValue) : (t.FieldValue = "",
            t.Answer = "")),
            t.FieldType == 4 && t.AllowMultiSelect && (t.FieldValue = Array.prototype.slice.call($("#" + i.containerId() + " .popover-markup input[parent-id=" + r.attr("id").substring(0, r.attr("id").indexOf("-")) + "]:checked").map(function() {
                return this.value
            })).join(","),
            t.Answer = t.FieldValue)
        }),
        $("#" + i.containerId() + " .udf-child").each(function(n, t) {
            var i = {
                Id: "",
                FieldValue: "",
                Answer: "",
                ParentId: $(t).data("udfParent"),
                ParentType: r.length > 0 ? r[0].ParentType : 0,
                FieldType: $(t).data("fieldType")
            }, f, e, u;
            switch ($(t).data("fieldType")) {
            case 1:
                f = $(t).children("textarea").length > 0 ? $(t).find("textarea") : $(t).find("input"),
                i.Id = f.attr("id").substring(0, f.attr("id").indexOf("-")),
                i.FieldValue = f.val();
                break;
            case 2:
                i.Id = $(t).children("div").attr("id").substring(0, $(t).children("div").attr("id").indexOf("-")),
                $(t).children(".date").data("DateTimePicker") != undefined && $(t).children(".date").data("DateTimePicker").date() ? i.FieldValue = moment($(t).children(".date").data("DateTimePicker").date()._d).format("YYYY-MM-D") : t.FieldValue = "";
                break;
            case 3:
                e = $(t).children("input"),
                i.Id = e.attr("id").substring(0, e.attr("id").indexOf("-")),
                i.FieldValue = e.val();
                break;
            case 4:
                u = $(t).children("select"),
                u.length > 0 ? (i.Id = u.attr("id").substring(0, u.attr("id").indexOf("-")),
                i.FieldValue = u.val()) : (i.Id = $(t).find(".multiselect-container").attr("id").substring(0, $(t).find(".multiselect-container").attr("id").indexOf("-")),
                i.FieldValue = Array.prototype.slice.call($(t).find(".popover-markup input[parent-id=" + i.Id + "]:checked").map(function() {
                    return this.value
                })).join(","))
            }
            $(t).is(":hidden") ? (i.FieldValue = "",
            i.Answer = "") : i.Answer = i.FieldValue,
            r.push(i)
        }),
        u = ko.observableArray([]),
        ko.mapping.fromJS(r, {}, u),
        t && (i.udfAnswers.remove(),
        $.each(u(), function(n, t) {
            i.udfAnswers.push({
                FieldValue: t.Answer,
                ServiceOrderId: -1,
                UdfTypeId: t.Id
            })
        })),
        u()
    }
    ,
    i.udfValueChanged = function(n, t) {
        var u = $(t.target), f = u.attr("parent-id") ? u.attr("parent-id") : u.attr("id"), r, s, h, o, e;
        if (f = f.indexOf("-") > 0 ? f.substring(0, f.indexOf("-")) : f,
        r = [],
        s = [],
        n.AllowMultiSelect && n.AllowMultiSelect() ? (r = $(t.currentTarget).parents(".multiselect-value-container").find(".popover-markup input:checked").map(function() {
            return parseInt(this.id, 10)
        }),
        i.serviceUdfValueChanged()) : (h = parseInt(u.val(), 10),
        r.push(isNaN(h) ? -1 : h)),
        $("#" + i.containerId() + " .udf-child[data-udf-parent=" + f + "]").each(function(n, t) {
            $.inArray($(t).data("udfParentItem"), r) === -1 && $(t).remove()
        }),
        typeof r == "string" && r.length > 0)
            e = $("#" + i.containerId() + " .udf-child[data-udf-parent-item=" + r + "]"),
            e.length !== 0 && e.remove(),
            s.push(r);
        else
            for (o = 0; o < r.length; o++)
                e = $("#" + i.containerId() + " .udf-child[data-udf-parent-item=" + r[o] + "]"),
                e.length !== 0 && e.remove(),
                s.push(r[o]);
        vems.ajaxPost({
            url: vems.AnonymousServerApiUrl() + "/GetDependentUserDefinedField",
            data: JSON.stringify({
                parentId: f,
                selectedItems: s
            }),
            success: function(n) {
                for (var k = JSON.parse(n.d), h, e, o, p, s, w, y, f, b, c = k.dependentUDFs.length - 1; c >= 0; c--) {
                    var t = k.dependentUDFs[c]
                      , l = t.Prompt
                      , it = vems.bookingServicesVM.activeServiceOrderId();
                    $.each(i.udfAnswers(), function(n, i) {
                        i.UdfTypeId() == t.Id && (t.Answer = i.FieldValue())
                    });
                    var r = $('<div class="form-group udf-child" child-control data-udf-parent="' + t.ParentUDFTypeID + '" data-udf-parent-item="' + t.ParentUDFItemID + '" data-field-type="' + t.FieldType + '" data-sequence=' + t.Sequence + "><\/div>")
                      , d = $("<label>" + l + "<\/label>")
                      , a = t.Id + "-" + i.containerId();
                    t.Required && d.addClass("required"),
                    d.attr("for", a).appendTo(r),
                    h = function(n) {
                        t.Required && (n.attr("required", "required"),
                        i.udfAnswers().length === 0 && (t.Answer = "")),
                        n.attr("id", a);
                        var r = $.grep(i.udfAnswers(), function(n) {
                            return n.UdfTypeId() === t.Id
                        }).length > 0;
                        (!t.Required || r) && n.val(vems.decodeHtml(t.Answer))
                    }
                    ,
                    e = u.hasClass("filter-checkbox") ? u.parents(".multiselect-container").siblings(".udf-child-container") : u.siblings(".udf-child-container");
                    switch (t.FieldType) {
                    case 1:
                        o = t.MultiLine ? $("<textarea type='text' class='form-control'>") : $("<input type='text' class='form-control'>");
                        o.off("change").on("change", function() {
                            i.serviceUdfValueChanged()
                        });
                        h(o),
                        o.appendTo(r),
                        r.appendTo(e),
                        o.val() && vems.postValueUpdate(o);
                        break;
                    case 2:
                        p = $("<div class='date input-group' child-control style='float: none;' id='" + a + "' data-date='" + t.Answer + "'><input type='text' class='form-control' aria-label='" + l + '\' /><span class="input-group-addon" tabindex="0" aria-label="' + (vems.screenText.edit + " " + l + " " + vems.screenText.date) + '" ><span class="fa fa-calendar"><\/span><\/span><\/div>'),
                        t.Required && p.find("input").attr("required", "required"),
                        p.appendTo(r),
                        r.appendTo(e);
                        $("#" + a).datetimepicker({
                            locale: moment.locale(),
                            defaultDate: i.udfAnswers().length > 0 || !t.Required ? t.Answer : null,
                            format: "ddd L",
                            ignoreReadonly: !0,
                            showTodayButton: !0,
                            showClose: !0,
                            debug: !0,
                            icons: {
                                today: "date-picker-today-btn"
                            },
                            widgetPositioning: {
                                horizontal: "left"
                            }
                        }).on("dp.change", function() {
                            i.serviceUdfValueChanged()
                        });
                        break;
                    case 3:
                        s = $("<input type='number' class='form-control vems-numeric-udf'>");
                        s.off("change").on("change", function() {
                            i.serviceUdfValueChanged()
                        });
                        h(s),
                        s.appendTo(r),
                        r.appendTo(e),
                        s.val() && vems.postValueUpdate(s);
                        break;
                    case 4:
                        if (t.AllowMultiSelect) {
                            var g = ""
                              , nt = ""
                              , tt = $.grep(i.udfAnswers(), function(n) {
                                return n.UdfTypeId() === t.Id
                            })[0]
                              , v = tt ? tt.FieldValue().split(",") : "";
                            v = v.length === 0 && !t.Required ? t.DefaultAnswer.split(",") : v,
                            w = [],
                            $.each(t.Items, function(n, r) {
                                var u = "", f;
                                (i.udfAnswers().length > 0 || !t.Required) && $.inArray(r.ID.toString(), v) >= 0 && (w.push(vems.decodeHtml(r.ItemDescription)),
                                u = "checked"),
                                f = '<div class="checkbox"><label><input type="checkbox" class="filter-checkbox" id="' + r.ID + "-" + i.containerId() + '" value="' + r.ID + '" parent-id="' + t.Id + '"' + u + "><span>" + vems.decodeHtml(r.ItemDescription) + "<\/span><\/label> <\/div>",
                                g += f
                            }),
                            nt = w.join(", "),
                            y = $('<div class="multiselect-container"><div class="multiselect-value-label">' + nt + '<\/div><div class="multiselect-value-container"><a class="multiselect-add-btn" tabindex="0" aria-label="' + vems.decodeHtml(vems.browse.addRemoveLabel) + l + (t.Required ? "required" : "") + '">' + vems.decodeHtml(vems.browse.addRemoveLabel) + '<\/a><div class="popover-markup dynamic-filter-popover"><div class="title hide"><a class="popover-close fa fa-close" tabindex="0" aria-label="' + (vems.browse.ListClose ? vems.browse.ListClose : vems.roomRequest.ListClose) + '" role="button"><\/a><\/div><div class="content hide form-group">' + g + "<\/div><\/div><\/div><\/div>"),
                            h(y),
                            y.appendTo(r),
                            r.appendTo(e);
                            y.find(".multiselect-add-btn").popover({
                                html: !0,
                                placement: vems.calculatePlacement,
                                sanitize: !1,
                                title: function() {
                                    return $(this).parent().find(".title").html()
                                },
                                content: function() {
                                    return $(this).parent().find(".content").html()
                                }
                            }).on("inserted.bs.popover", function() {
                                var n = $(this);
                                $.each(n.siblings(".popover").find("input"), function(t, i) {
                                    var r = n.siblings(".popover-markup").find("input[id=" + i.id + "]")[0].checked;
                                    $(i).prop("checked", r)
                                })
                            }).on("show.bs.popover", function() {
                                $("body").append('<div class="udf-overlay">')
                            }).on("hide.bs.popover", function() {
                                $(".udf-overlay").remove()
                            })
                        } else {
                            f = $("<select type='text' class='form-control'>"),
                            f.append('<option value=""><\/option>'),
                            b = !1,
                            $.each(t.Items, function(n, i) {
                                var r = $('<option value="' + i.ID + '">' + vems.decodeHtml(i.ItemDescription) + "<\/option>");
                                t.Required || i.ID != t.Answer || (r.prop("selected", "selected"),
                                b = !0),
                                r.appendTo(f)
                            }),
                            b || f.val(""),
                            h(f),
                            f.appendTo(r),
                            r.appendTo(e),
                            f.val() && vems.postValueUpdate(f);
                            f.off("change").on("change", function() {
                                i.serviceUdfValueChanged()
                            })
                        }
                    }
                }
                vems.accessbleBySpaceKey("child"),
                vems.afterChildUdfRendered && $.isFunction(vems.afterChildUdfRendered) && vems.afterChildUdfRendered()
            }
        })
    }
    ,
    i.serviceUdfValueChanged = function() {
        if (vems.serviceUdfValueChanged && $.isFunction(vems.serviceUdfValueChanged) && i.initialized()) {
            var n = i.containerId().substring(i.containerId().indexOf("-") + 1)
              , t = parseInt(n.substring(0, n.indexOf("-")))
              , r = parseInt(n.substring(n.indexOf("-") + 1));
            vems.serviceUdfValueChanged(t, r)
        }
    }
    ,
    i.serviceUdfInit = function() {
        $("#" + i.containerId() + " .udf .date").each(function(n, t) {
            $("#" + $(t).attr("id")).datetimepicker({
                locale: moment.locale(),
                defaultDate: $(t).data("date"),
                format: "ddd L",
                ignoreReadonly: !0,
                showTodayButton: !0,
                showClose: !0,
                debug: !0,
                icons: {
                    today: "date-picker-today-btn"
                },
                widgetPositioning: {
                    horizontal: "left"
                }
            }).on("dp.change", function(n) {
                var t = ko.dataFor(this);
                t.Answer(n.date)
            });
            t.ariaLive = "polite";
            var i = $.trim(t.parentElement.textContent)
              , r = t.children[1];
            r.ariaLabel = vems.screenText.edit + " " + i + " " + vems.screenText.date
        }),
        $("#" + i.containerId() + " .multiselect-value-label").each(function(n, t) {
            var i = ko.dataFor(t), r = "", u, f, e;
            i.Answer().length > 0 && (u = i.Answer().split(","),
            u.length > 0 ? (f = [],
            $.each(i.Items(), function(n, t) {
                $.inArray(t.ID().toString(), u) != -1 && f.push(vems.decodeHtml(t.ItemDescription()))
            }),
            r = f.join(", ")) : (e = $.grep(i.Items(), function(n) {
                return n.ID() == i.Answer()
            })[0],
            r = vems.decodeHtml(e.ItemDescription())),
            $(this).text(r))
        });
        $("#" + i.containerId() + " .multiselect-add-btn").popover({
            html: !0,
            placement: vems.calculatePlacement,
            sanitize: !1,
            title: function() {
                return $(this).parent().find(".title").html()
            },
            content: function() {
                return $(this).parent().find(".content").html()
            }
        }).on("inserted.bs.popover", function() {
            activeMultiSelect = document.activeElement;
            var n = $(this);
            $.each(n.siblings(".popover").find("input"), function(t, i) {
                var r = n.siblings(".popover-markup").find("input[id=" + i.id + "]")[0].checked;
                $(i).prop("checked", r)
            })
        }).on("show.bs.popover", function() {
            $("body").append('<div class="udf-overlay">')
        }).on("hide.bs.popover", function() {
            $(".udf-overlay").remove(),
            activeMultiSelect.focus()
        });
        $("#" + i.containerId() + " .multiselect-container").each(function(n, t) {
            var r = ko.dataFor(t), u;
            r.Answer() && r.Answer().length > 0 && r.FieldType() == 4 && r.AllowMultiSelect() && (u = $("#" + r.Id() + "-" + i.containerId()),
            u.find("input").each(function(n, t) {
                var i = r.Answer().split(",");
                i.indexOf(t.value) !== -1 && ($(t).prop("checked", !0),
                $(t).change())
            }))
        }),
        i.initialized(!0)
    }
}
var vems = vems || {}, activeMultiSelect;
vems.userDefinedFieldViewModel = function(n) {
    var t = this;
    t.Udfs = ko.observableArray(),
    t.PreviouslyEditedChildrenIDs = ko.observableArray(),
    ko.isObservable(n) ? t.Udfs = n : ko.mapping.fromJS(n, {}, t.Udfs),
    $.each(t.Udfs(), function(n, t) {
        t.Answer(vems.decodeHtml(t.Answer())),
        t.Items().length > 0 && $.each(t.Items(), function(n, t) {
            t.ItemDescription(vems.decodeHtml(t.ItemDescription()))
        })
    }),
    t.getUdfsForSave = function() {
        var n = ko.toJS(t.Udfs);
        return $(n).each(function(n, t) {
            if (t.FieldType == 1 && t.MultiLine && (t.Answer = $("#" + t.Id).val()),
            t.FieldType == 2) {
                var i = $("#" + t.Id).data("DateTimePicker");
                i && i.date() != null ? (t.FieldValue = moment(i.date()._d).format("YYYY-MM-D"),
                t.Answer = t.FieldValue) : i && (t.FieldValue = "",
                t.Answer = "")
            }
            t.FieldType == 4 && t.AllowMultiSelect && (t.FieldValue = Array.prototype.slice.call($(".popover-markup input[parent-id=" + t.Id + "]:checked").map(function() {
                return this.id
            })).join(","),
            t.Answer = t.FieldValue)
        }),
        $("#reservation-udf-container .udf-child").each(function(t, i) {
            var r = {
                Id: "",
                FieldValue: "",
                Answer: "",
                Items: [],
                ParentId: $(i).data("udfParent"),
                ParentType: n.length > 0 ? n[0].ParentType : 0,
                FieldType: $(i).data("fieldType")
            }, f, e, u;
            switch ($(i).data("fieldType")) {
            case 1:
                f = $(i).children("textarea").length > 0 ? $(i).find("textarea") : $(i).find("input"),
                r.Id = f.attr("id"),
                r.FieldValue = f.val();
                break;
            case 2:
                r.Id = $(i).children("div").attr("id"),
                $(i).children(".date").data("DateTimePicker") != undefined && $(i).children(".date").data("DateTimePicker").date() ? r.FieldValue = moment($(i).children(".date").data("DateTimePicker").date()._d).format("YYYY-MM-D") : i.FieldValue = "";
                break;
            case 3:
                e = $(i).children("input"),
                r.Id = e.attr("id"),
                r.FieldValue = e.val();
                break;
            case 4:
                u = $(i).children("select"),
                u.length > 0 ? (r.Id = u.attr("id"),
                r.FieldValue = u.val()) : (r.Id = $(i).find(".multiselect-container").attr("id"),
                r.FieldValue = Array.prototype.slice.call($(i).find(".popover-markup input[parent-id=" + r.Id + "]:checked").map(function() {
                    return this.id
                })).join(","))
            }
            $(i).is(":hidden") && r.FieldValue === "" ? (r.FieldValue = "",
            r.Answer = "") : r.Answer = r.FieldValue,
            n.push(r)
        }),
        n
    }
}
,
vems.udfInit = function() {
    $(".udf .date").each(function(n, t) {
        $("#" + $(t).attr("id")).datetimepicker({
            locale: moment.locale(),
            defaultDate: $(t).data("date"),
            format: "ddd L",
            ignoreReadonly: !0,
            showTodayButton: !0,
            showClose: !0,
            debug: !0,
            icons: {
                today: "date-picker-today-btn"
            },
            widgetPositioning: {
                horizontal: "left"
            }
        })
    }),
    $(".multiselect-value-label").each(function(n, t) {
        var i = ko.dataFor(t), r = "", u, f, e;
        i.Answer().length > 0 && (u = i.Answer().split(","),
        u.length > 0 ? (f = [],
        $.each(i.Items(), function(n, t) {
            $.inArray(t.ID().toString(), u) != -1 && f.push(vems.decodeHtml(t.ItemDescription()))
        }),
        r = f.join(", ")) : (e = $.grep(i.Items(), function(n) {
            return n.ID() == i.Answer()
        })[0],
        r = vems.decodeHtml(e.ItemDescription())),
        $(this).text(r))
    });
    $(".multiselect-add-btn").popover({
        html: !0,
        placement: vems.calculatePlacement,
        sanitize: !1,
        title: function() {
            return $(this).parent().find(".title").html()
        },
        content: function() {
            return $(this).parent().find(".content").html()
        }
    }).on("inserted.bs.popover", function() {
        var n = $(this);
        $.each(n.siblings(".popover").find("input"), function(t, i) {
            var r = n.siblings(".popover-markup").find("input[id=" + i.id + "]")[0].checked;
            $(i).prop("checked", r)
        })
    }).on("show.bs.popover", function() {
        var n = $('<div class="udf-overlay">').click(function() {
            $(".multiselect-add-btn").popover("hide")
        });
        $("body").append(n)
    }).on("hide.bs.popover", function() {
        $(".udf-overlay").remove();
        $(this).off("click").on("click", function() {
            $(this).popover("show")
        })
    });
    $(".multiselect-container").each(function(n, t) {
        var i = ko.dataFor(t), r;
        i.Answer() && i.Answer().length > 0 && !i.Required() && i.FieldType() == 4 && i.AllowMultiSelect() && (r = $("#" + i.Id()),
        r.find("input").each(function(n, t) {
            t.id == i.Answer() && $(t).prop("checked")
        }))
    }),
    $.isFunction(vems.onUdfInit) && vems.onUdfInit()
}
,
vems.udfValueChanged = function(n, t) {
    var r = $(t.target), s = r.attr("parent-id") ? r.attr("parent-id") : r.attr("id"), i = [], e = [], o, f, u;
    if (n.AllowMultiSelect && n.AllowMultiSelect() ? i = $(t.currentTarget).parents(".multiselect-value-container").find(".popover-markup input:checked").map(function() {
        return parseInt(this.id, 10)
    }) : (o = parseInt(r.val(), 10),
    i.push(isNaN(o) ? -1 : o)),
    $(".udf-child[data-udf-parent=" + s + "]").each(function(n, t) {
        $.inArray($(t).data("udfParentItem"), i) === -1 && $(t).remove()
    }),
    typeof i == "string" && i.length > 0)
        u = $(".udf-child[data-udf-parent-item=" + i + "]"),
        u.length !== 0 && u.remove(),
        e.push(i);
    else
        for (f = 0; f < i.length; f++)
            u = $(".udf-child[data-udf-parent-item=" + i[f] + "]"),
            u.length !== 0 && u.remove(),
            e.push(i[f]);
    vems.ajaxPost({
        url: vems.AnonymousServerApiUrl() + "/GetDependentUserDefinedField",
        data: JSON.stringify({
            parentId: s,
            selectedItems: e
        }),
        success: function(n) {
            for (var b = JSON.parse(n.d), f = typeof editReservationModel != "undefined" && editReservationModel && editReservationModel.udfAnswers && editReservationModel.udfAnswers.length > 0, o = vems.bookingServicesVM && vems.editServicesVM && vems.editServicesVM.udfAnswers && vems.editServicesVM.udfAnswers().length > 0, t, s, k, i, v, it, h, e, c, p, l, y, u, w, a = b.dependentUDFs.length - 1; a >= 0; a--) {
                t = b.dependentUDFs[a],
                s = t.Prompt,
                f = f && editReservationModel.userDefinedFields.PreviouslyEditedChildrenIDs.indexOf(t.ParentUDFTypeID + "-" + t.ParentUDFItemID) > -1,
                f && $.each(editReservationModel.udfAnswers, function(n, i) {
                    i.UDFTypeID == t.Id && (t.Answer = i.FieldValue)
                }),
                o && (k = vems.bookingServicesVM.activeServiceOrderId(),
                $.each(vems.editServicesVM.udfAnswers(), function(n, i) {
                    i.ServiceOrderID == k && i.UDFTypeID == t.Id && (t.Answer = i.FieldValue)
                })),
                i = $('<div class="form-group udf-child" child-control data-udf-parent="' + t.ParentUDFTypeID + '" data-udf-parent-item="' + t.ParentUDFItemID + '" data-field-type="' + t.FieldType + '" data-sequence=' + t.Sequence + "><\/div>"),
                v = $('<label tabindex="0">' + s + "<\/label>"),
                t.Required && v.addClass("required"),
                v.attr("for", t.Id).appendTo(i),
                v.attr("aria-label", s).appendTo(i),
                h = function(n) {
                    t.Required && (n.attr("required", "required"),
                    f || o || (t.Answer = "")),
                    n.attr("id", t.Id),
                    (f || o || !t.Required) && n.val(t.Answer)
                }
                ,
                e = r.hasClass("filter-checkbox") ? r.parents(".multiselect-container").siblings(".udf-child-container") : r.siblings(".udf-child-container");
                switch (t.FieldType) {
                case 1:
                    c = t.MultiLine ? $("<textarea type='text' class='form-control'>") : $("<input type='text' class='form-control'>"),
                    h(c),
                    c.appendTo(i),
                    i.appendTo(e),
                    c.val() && vems.postValueUpdate(c);
                    break;
                case 2:
                    p = $("<div class='date input-group' child-control style='float: none;' id='" + t.Id + "' data-date='" + t.Answer + "'><input type='text' class='form-control' aria-label='" + s + '\' /><span class="input-group-addon" tabindex="0"><span class="fa fa-calendar"><\/span><\/span><\/div>'),
                    t.Required && p.find("input").attr("required", "required"),
                    p.appendTo(i),
                    i.appendTo(e),
                    $("#" + t.Id).datetimepicker({
                        locale: moment.locale(),
                        defaultDate: f || o || !t.Required ? t.Answer : null,
                        format: "ddd L",
                        ignoreReadonly: !0,
                        showTodayButton: !0,
                        showClose: !0,
                        debug: !0,
                        icons: {
                            today: "date-picker-today-btn"
                        },
                        widgetPositioning: {
                            horizontal: "left"
                        }
                    });
                    break;
                case 3:
                    l = $("<input type='number' class='form-control vems-numeric-udf'>"),
                    h(l),
                    l.appendTo(i),
                    i.appendTo(e),
                    l.val() && vems.postValueUpdate(l);
                    break;
                case 4:
                    if (t.AllowMultiSelect) {
                        var d = ""
                          , g = ""
                          , tt = t.Answer.split(",")
                          , nt = [];
                        $.each(t.Items, function(n, i) {
                            var r = "", u;
                            (f || o || !t.Required) && $.inArray(i.ID.toString(), tt) >= 0 && (nt.push(vems.decodeHtml(i.ItemDescription)),
                            r = "checked"),
                            u = '<div class="checkbox"><label><input type="checkbox" class="filter-checkbox" id="' + i.ID + '" value="' + i.ID + '" parent-id="' + t.Id + '"' + r + "><span>" + vems.decodeHtml(i.ItemDescription) + "<\/span><\/label> <\/div>",
                            d += u
                        }),
                        g = nt.join(", "),
                        y = $('<div class="multiselect-container"><div class="multiselect-value-label">' + g + '<\/div><div class="multiselect-value-container" ><a class="multiselect-add-btn" tabindex="0"  aria-label="' + vems.decodeHtml(vems.browse.addRemoveLabel) + s + (t.Required ? "required" : "") + '">' + vems.decodeHtml(vems.browse.addRemoveLabel) + '<\/a><div class="popover-markup dynamic-filter-popover"><div class="title hide"><a class="popover-close fa fa-close" tabindex="0" aria-label="' + (vems.browse.ListClose ? vems.browse.ListClose : vems.roomRequest.ListClose) + '" role="button"><\/a><\/div><div class="content hide form-group">' + d + "<\/div><\/div><\/div><\/div>"),
                        h(y),
                        y.appendTo(i),
                        i.appendTo(e);
                        y.find(".multiselect-add-btn").popover({
                            html: !0,
                            placement: vems.calculatePlacement,
                            sanitize: !1,
                            title: function() {
                                return $(this).parent().find(".title").html()
                            },
                            content: function() {
                                return $(this).parent().find(".content").html()
                            }
                        }).on("inserted.bs.popover", function() {
                            var n = $(this);
                            $.each(n.siblings(".popover").find("input"), function(t, i) {
                                var r = n.siblings(".popover-markup").find("input[id=" + i.id + "]")[0].checked;
                                $(i).prop("checked", r)
                            })
                        }).on("show.bs.popover", function() {
                            var n = $('<div class="udf-overlay">').click(function() {
                                $(".multiselect-add-btn").popover("hide")
                            });
                            $("body").append(n)
                        }).on("hide.bs.popover", function() {
                            $(".udf-overlay").remove();
                            $(this).off("click").on("click", function() {
                                $(this).popover("show")
                            })
                        })
                    } else
                        u = $("<select type='text' class='form-control'>"),
                        u.append('<option value=""><\/option>'),
                        w = !1,
                        $.each(t.Items, function(n, i) {
                            var r = $('<option value="' + i.ID + '">' + vems.decodeHtml(i.ItemDescription) + "<\/option>");
                            t.Required || i.ID != t.Answer || (r.prop("selected", "selected"),
                            w = !0),
                            r.appendTo(u)
                        }),
                        w || u.val(""),
                        h(u),
                        u.appendTo(i),
                        i.appendTo(e),
                        u.val() && vems.postValueUpdate(u)
                }
            }
            vems.accessbleBySpaceKey("child"),
            vems.afterChildUdfRendered && $.isFunction(vems.afterChildUdfRendered) && vems.afterChildUdfRendered()
        }
    })
}
;
$(document).on("click", "#reservation-udf-container .popover-close", function() {
    $(this).parents(".multiselect-value-container").find(".multiselect-add-btn").popover("hide")
});
$(document).on("change", "#reservation-udf-container .multiselect-value-container input", function(n) {
    var r = $(this).parents(".checkbox").siblings().find("input:checked"), i, t;
    $("input[id = " + this.id + "]").prop("checked", this.checked),
    i = [],
    t = [],
    this.checked && (i.push($(this).val()),
    t.push($(this).siblings().text())),
    $.each(r, function(n, r) {
        i.push($(r).val()),
        t.push($(r).siblings().text())
    }),
    $(this).parents(".multiselect-value-container").siblings(".multiselect-value-label").text(t.join(", ")),
    i.length ? $(this).parents(".multiselect-value-container").siblings(".multiselect-value-label").attr("tabindex", "0").attr("aria-label", t.join(", ")) : $(this).parents(".multiselect-value-container").siblings(".multiselect-value-label").removeAttr("tabindex"),
    vems.udfValueChanged(ko.dataFor(this), n)
});
vems.calculatePlacement = function(n, t) {
    var i = t.getBoundingClientRect()
      , r = document.body.clientWidth
      , u = document.body.clientHeith;
    return i.left > r * .34 && i.width < r * .67 ? "left" : i.left < r * .34 && i.width < r * .67 ? "right" : i.top < 110 ? "bottom" : "top"
}
,
vems.accessbleBySpaceKey = function(n) {
    $.each($("[" + n + "-control]>.multiselect-container ,[" + n + "-control]>span.input-group-addon"), function(n, t) {
        t.hasAttribute("events") || (t.setAttribute("events", 1),
        t.addEventListener("keypress", function(n) {
            n.keyCode == 32 && (n.target.click(),
            n.preventDefault())
        }))
    })
}
,
vems = vems || {},
vems.calculatePlacement = function(n, t) {
    var i = t.getBoundingClientRect()
      , r = document.body.clientWidth
      , u = document.body.clientHeith;
    return i.left > r * .34 && i.width < r * .67 ? "left" : i.left < r * .34 && i.width < r * .67 ? "right" : i.top < 110 ? "bottom" : "top"
}
;
$(document).off("click", '.udf-container:not([id="reservation-udf-container"]) .popover-close').on("click", '.udf-container:not([id="reservation-udf-container"]) .popover-close', function() {
    $(this).parents(".multiselect-value-container").find("a.multiselect-add-btn").click()
});
$(document).off("click", ".udf-overlay").on("click", ".udf-overlay", function() {
    $(".multiselect-value-container .popover .popover-close").click()
});
$(document).off("change", '.udf-container:not([id="reservation-udf-container"]) .multiselect-value-container input').on("change", '.udf-container:not([id="reservation-udf-container"]) .multiselect-value-container input', function(n) {
    var u = $(this).parents(".checkbox").siblings().find("input:checked"), i, t, r;
    $("input[id = " + this.id + "]").prop("checked", this.checked),
    i = [],
    t = [],
    this.checked && (i.push($(this).val()),
    t.push($(this).siblings().text())),
    $.each(u, function(n, r) {
        i.push($(r).val()),
        t.push($(r).siblings().text())
    }),
    $(this).parents(".multiselect-value-container").siblings(".multiselect-value-label").text(t.join(", ")),
    r = ko.dataFor($(this).closest(".udf-container")[0]),
    r.udfValueChanged(ko.dataFor(this), n)
});
vems.accessbleBySpaceKey = function(n) {
    $.each($("[" + n + "-control]>.multiselect-container ,[" + n + "-control]>span.input-group-addon"), function(n, t) {
        t.hasAttribute("events") || (t.setAttribute("events", 1),
        t.addEventListener("keypress", function(n) {
            (n.keyCode === 32 || n.keyCode === 13) && (n.target.click(),
            n.preventDefault())
        }))
    })
}