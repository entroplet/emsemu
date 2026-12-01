//Check for ES6 Support
try {
    //if (/Edge/.test(navigator.userAgent)) {
    //    throw "Edge";
    //}
    Function("() => {}");
}
catch (err) {
    document.title = "Incompatible Web Browser";
    document.body.innerHTML = "<div style='margin-top: 25px;text-align:center'><h1>Incompatible Web Browser</h1><div>Your web browser is out of date and does not support technologies required by EMS Web App.</div><div>Please switch to a different Web Browser or contact the <a href='https://www.haverford.edu/instructional-information-technology-services/prodesk' target='_blank'>ProDesk</a> if you need further assistance.</div><br><p>Your Web Browser:<br>"+navigator.userAgent+"</p></div>";
}

