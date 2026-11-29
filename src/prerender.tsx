import React from 'react';
import {renderToString} from 'react-dom/server';
import Landing from './components/Landing';
export const markup=renderToString(<Landing/>);
