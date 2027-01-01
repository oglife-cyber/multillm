set -eux
adb install Multillm.apk
adb shell am start -W -n app.multillm/.MainActivity
sleep 12
adb exec-out screencap -p > screen.png
adb shell pidof app.multillm
