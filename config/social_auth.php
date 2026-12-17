<?php

return [
    'enabled' => (bool) env('GOOGLE_LOGIN_ENABLED', false),
    'allowed_roles' => ['user'],
    'throttle' => env('GOOGLE_AUTH_THROTTLE', '10,1'),
];
