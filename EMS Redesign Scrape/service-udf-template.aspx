

<div class="udf-container" data-bind="foreach: udfs">
    <!-- ko if: FieldType() == 1  -->
    <!-- ko if: !MultiLine() -->
    <div class="form-group udf" data-bind="css: { child: ParentUDFTypeID() > 0 }">
        <label data-bind="html: Prompt, attr: { for: Id() + '-' + $parent.containerId() }, css: { required: Required() }"></label>
        <!-- ko if: vems.maxInputLength -->
        <input type="text" class="form-control" data-bind="attr: { id: Id() + '-' + $parent.containerId(), required: Required() ? 'required' : null, 'maxlength': vems.maxInputLength }, textInput: Answer, uniqueName: true">
        <!-- /ko -->
        <!-- ko ifnot: vems.maxInputLength -->
        <input type="text" class="form-control" data-bind="attr: { id: Id() + '-' + $parent.containerId(), required: Required() ? 'required' : null }, textInput: Answer, uniqueName: true">
        <!-- /ko -->
        <div class="udf-child-container"></div>
    </div>
    <!-- /ko -->
    <!-- ko if: MultiLine() -->
    <div class="form-group udf" data-bind="css: { child: ParentUDFTypeID() > 0 }">
        <label data-bind="html: Prompt, attr: { for: Id() + '-' + $parent.containerId() }, css: { required: Required() }"></label>
        <!-- ko if: vems.maxInputLength -->
        <textarea class="form-control" data-bind="attr: { id: Id() + '-' + $parent.containerId(), required: Required() ? 'required' : null, 'maxlength': vems.maxInputLength }, textInput: Answer, uniqueName: true"></textarea>
        <!-- /ko -->
        <!-- ko ifnot: vems.maxInputLength -->
        <textarea class="form-control" data-bind="attr: { id: Id() + '-' + $parent.containerId(), required: Required() ? 'required' : null }, textInput: Answer, uniqueName: true"></textarea>
        <!-- /ko -->
        <div class="udf-child-container"></div>
    </div>
    <!-- /ko -->
    <!-- /ko -->
    <!-- ko if: FieldType() == 2  -->
    <div class="form-group udf" data-bind="css: { child: ParentUDFTypeID() > 0 }">
        <label data-bind="html: Prompt, attr: { for: Id() + '-' + $parent.containerId() }, css: { required: Required() }"></label>
        <div class="date input-group" style="float: none;" parent-control data-bind="attr: { id: Id() + '-' + $parent.containerId(), 'data-date': Answer }">
            <input type="text" class="form-control" data-bind="attr: { required: Required() ? 'required': null,'aria-label':Prompt}" maxlength="255" />
            <span class="input-group-addon" tabindex="0"><span class="fa fa-calendar"></span></span>
        </div>
        <div class="udf-child-container"></div>
    </div>
    <!-- /ko -->
    <!-- ko if: FieldType() == 3  -->
    <div class="form-group udf" data-bind="css: { child: ParentUDFTypeID() > 0 }">
        <label data-bind="html: Prompt, attr: { for: Id() + '-' + $parent.containerId() }, css: { required: Required() }"></label>
        <!-- ko if: vems.maxInputLength -->
        <input type="number" class="form-control vems-numeric-udf" data-bind="attr: { id: Id() + '-' + $parent.containerId(), required: Required() ? 'required' : null, 'max': vems.maxInputLength > 10 ? 2147483647 : (Math.pow(10, vems.maxInputLength) - 1), 'min': vems.maxInputLength > 10 ? -2147483648 : ((Math.pow(10, vems.maxInputLength) - 1) * -1) }, textInput: Answer, uniqueName: true" />
        <!-- /ko -->
        <!-- ko ifnot: vems.maxInputLength -->
        <input type="number" class="form-control vems-numeric-udf" data-bind="attr: { id: Id() + '-' + $parent.containerId(), required: Required() ? 'required' : null }, textInput: Answer, uniqueName: true" />
        <!-- /ko -->
        <div class="udf-child-container"></div>
    </div>
    <!-- /ko -->
    <!-- ko if: FieldType() == 4  -->
    <!-- ko if: AllowMultiSelect() -->
    <div class="form-group udf" parent-control data-bind="css: { child: ParentUDFTypeID() > 0 }">
        <label data-bind="html: Prompt(), attr: { for: Id() + '-' + $parent.containerId() }, css: { required: Required() }"></label>
        <div class="multiselect-container" data-bind="attr: { required: Required() ? 'required' : null }">
            <div class="multiselect-value-label" tabindex="0" data-bind="event:{'focus':ariaFocusGeneral}"></div>
            <div class="multiselect-value-container" data-bind="attr: { id: Id() + '-' + $parent.containerId() }">
                <a class="multiselect-add-btn" onkeydown="handleKeypress(event)" aria-haspopup="true" data-bind="text: $parent.screenText.addRemoveLabel ,attr:{'aria-label':vems.decodeHtml(vems.browse.addRemoveLabel) + Prompt() + (Required() ? ' required' : '')}"  tabindex="0" href="javascript: void(0)" onkeydown="javascript: void(0)"></a>
                <div class="popover-markup dynamic-filter-popover">
                    <div class="title hide"><a class="popover-close fa fa-close" tabindex="0" onkeypress="handleKeypress(event)" aria-label="Close"></a></div>
                    <div class="content hide form-group" data-bind="foreach: Items">
                        <div class="checkbox">
                            <label>
                                <input type="checkbox" class="filter-checkbox" data-bind="value: ID, attr: { Id: ID() + '-' + $parents[1].containerId(), 'parent-id': $parent.Id }">
                                <span data-bind="text: vems.decodeHtml(ItemDescription())"></span>
                            </label>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <div class="udf-child-container"></div>
    </div>
    <!-- /ko -->
    <!-- ko if: !AllowMultiSelect() -->
    <div class="form-group udf" data-bind="css: { child: ParentUDFTypeID() > 0 }">
        <label data-bind="html: Prompt, attr: { for: Id() + '-' + $parent.containerId() }, css: { required: Required() }"></label>
        <select class="form-control" data-bind="event: { change: $parent.udfValueChanged }, attr: { id: Id() + '-' + $parent.containerId(), required: Required() ? 'required' : null }, options: Items,
                            optionsText: 'ItemDescription',
                            optionsValue: 'ID',
                            value: Answer,
                            optionsCaption: 'Choose one',
                            uniqueName: true"></select>
        <div class="udf-child-container"></div>
    </div>
    <!-- /ko -->
    <!-- /ko -->
</div>
<div data-bind="template: { afterRender: serviceUdfInit }"><span></span></div>
  